package ua.ironforce.integration

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

data class IronSession(val accountId: String, val access: String, val refresh: String)
data class IronFailure(val status: Int, val error: String?, val retryAfter: String?) :
    IOException("IRON API HTTP $status")

/** Use one instance per account in the application process. */
class IronTokenVault(context: Context, private val accountId: String) {
    private val prefs = context.getSharedPreferences("iron-v2-sessions", Context.MODE_PRIVATE)
    private val alias = "iron-v2-$accountId"

    private fun key(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(alias, null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").run {
            init(KeyGenParameterSpec.Builder(alias,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
            generateKey()
        }
    }

    fun load(): IronSession? {
        val stored = prefs.getString(alias, null) ?: return null
        val bytes = Base64.decode(stored, Base64.NO_WRAP)
        require(bytes.size > 12)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, bytes.copyOfRange(0, 12)))
        val json = JSONObject(String(cipher.doFinal(bytes.copyOfRange(12, bytes.size)), Charsets.UTF_8))
        return IronSession(accountId, json.getString("accessToken"), json.getString("refreshToken"))
    }

    fun save(session: IronSession) {
        require(session.accountId == accountId)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key())
        val json = JSONObject().put("accessToken", session.access).put("refreshToken", session.refresh)
        val encrypted = cipher.iv + cipher.doFinal(json.toString().toByteArray(Charsets.UTF_8))
        check(cipher.iv.size == 12)
        check(prefs.edit().putString(alias, Base64.encodeToString(encrypted, Base64.NO_WRAP)).commit())
    }

    fun clear() {
        check(prefs.edit().remove(alias).commit())
        KeyStore.getInstance("AndroidKeyStore").apply { load(null); deleteEntry(alias) }
    }
}

class IronV2Api(server: String, allowLoopbackDebug: Boolean = false) {
    private val base = URI.create(server.trimEnd('/'))
    private val refreshLock = Mutex()

    init {
        require(base.host != null && base.userInfo == null && base.path.isNullOrEmpty()
            && base.query == null && base.fragment == null)
        require(base.scheme == "https" || (allowLoopbackDebug && base.scheme == "http" &&
            base.host in setOf("localhost", "127.0.0.1")))
    }

    suspend fun login(email: String, password: String, device: String): IronSession =
        withContext(Dispatchers.IO) {
            val json = request("POST", "/auth/mobile/login", JSONObject()
                .put("email", email).put("password", password).put("device", device))
            session(json.getJSONObject("account").getString("id"), json)
        }

    suspend fun pull(account: String, vault: IronTokenVault, cursor: Long): JSONObject =
        authorized(account, vault, "GET", "/sync/pull?cursor=$cursor")

    suspend fun push(account: String, vault: IronTokenVault, operation: JSONObject): JSONObject =
        authorized(account, vault, "POST", "/sync/push", operation)

    suspend fun logout(vault: IronTokenVault) = withContext(Dispatchers.IO) {
        refreshLock.withLock {
            try {
                vault.load()?.let {
                    request("POST", "/auth/mobile/logout", JSONObject().put("refreshToken", it.refresh))
                }
            } finally { vault.clear() }
        }
    }

    private fun session(account: String, json: JSONObject) =
        IronSession(account, json.getString("accessToken"), json.getString("refreshToken"))

    private suspend fun authorized(account: String, vault: IronTokenVault, method: String,
                                   path: String, body: JSONObject? = null): JSONObject =
        withContext(Dispatchers.IO) {
            val held = refreshLock.withLock { vault.load() } ?: throw IronFailure(401, "unauthorized", null)
            require(held.accountId == account)
            try { request(method, path, body, held.access) }
            catch (error: IronFailure) {
                if (error.status != 401) throw error
                val active = refreshLock.withLock {
                    val current = vault.load() ?: throw IronFailure(401, "unauthorized", null)
                    require(current.accountId == account)
                    if (current.access != held.access) current else {
                        try {
                            val data = request("POST", "/auth/mobile/refresh",
                                JSONObject().put("refreshToken", current.refresh))
                            session(account, data).also(vault::save)
                        } catch (refreshError: IronFailure) {
                            if (refreshError.status == 401) vault.clear()
                            throw refreshError
                        }
                    }
                }
                request(method, path, body, active.access)
            }
        }

    private fun request(method: String, path: String, body: JSONObject? = null,
                        token: String? = null): JSONObject {
        val conn = base.resolve("/api/v1$path").toURL().openConnection() as HttpURLConnection
        try {
            conn.requestMethod = method
            conn.instanceFollowRedirects = false
            conn.connectTimeout = 10_000
            conn.readTimeout = 20_000
            conn.setRequestProperty("Accept", "application/json")
            token?.let { conn.setRequestProperty("Authorization", "Bearer $it") }
            body?.let {
                conn.doOutput = true
                conn.setRequestProperty("Content-Type", "application/json")
                conn.outputStream.use { output -> output.write(it.toString().toByteArray(Charsets.UTF_8)) }
            }
            val status = conn.responseCode
            val stream = if (status in 200..299) conn.inputStream else conn.errorStream
            val value = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            val json = runCatching { JSONObject(value) }.getOrNull()
            if (status !in 200..299) throw IronFailure(status, json?.optString("error"),
                conn.getHeaderField("Retry-After"))
            return json ?: throw IOException("Invalid JSON")
        } finally { conn.disconnect() }
    }
}
