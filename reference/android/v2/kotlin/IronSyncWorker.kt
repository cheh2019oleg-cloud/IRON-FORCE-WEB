package ua.ironforce.integration

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import org.json.JSONObject
import java.io.IOException
import java.util.concurrent.TimeUnit

data class PendingIronOperation(val operationId: String, val payload: JSONObject)

/** Implement transactionally in Work's Room database, scoped on every query by accountId. */
interface IronSyncStore {
    suspend fun pending(accountId: String, limit: Int): List<PendingIronOperation>
    suspend fun ack(accountId: String, operationId: String, revision: Long)
    suspend fun block(accountId: String, operationId: String, reason: String)
    suspend fun cursor(accountId: String): Long
    suspend fun applyPage(accountId: String, expectedCursor: Long, page: JSONObject): Boolean
}

interface IronSyncHost {
    val ironApi: IronV2Api
    val ironStore: IronSyncStore
    fun ironVault(accountId: String): IronTokenVault
    fun isIronAccountActive(accountId: String): Boolean
}

class IronSyncWorker(context: Context, parameters: WorkerParameters) :
    CoroutineWorker(context, parameters) {
    override suspend fun doWork(): Result {
        val host = applicationContext as? IronSyncHost ?: return Result.failure()
        val account = inputData.getString("accountId") ?: return Result.failure()
        if (!host.isIronAccountActive(account)) return Result.success()
        val store = host.ironStore
        val vault = host.ironVault(account)
        try {
            for (row in store.pending(account, 50)) {
                if (!host.isIronAccountActive(account)) return Result.success()
                val payload = JSONObject(row.payload.toString())
                    .put("expectedAccountId", account).put("operationId", row.operationId)
                try {
                    val response = host.ironApi.push(account, vault, payload)
                    store.ack(account, row.operationId, response.getLong("version"))
                } catch (error: IronFailure) {
                    when (error.status) {
                        400, 403, 409 -> store.block(account, row.operationId, error.error ?: "validation")
                        else -> throw error
                    }
                }
            }
            repeat(25) {
                if (!host.isIronAccountActive(account)) return Result.success()
                val previous = store.cursor(account)
                val data = host.ironApi.pull(account, vault, previous)
                check(data.getInt("version") == 2 && data.getLong("cursor") >= previous)
                if (!host.isIronAccountActive(account)) return Result.success()
                if (store.applyPage(account, previous, data) && !data.getBoolean("hasMore")) {
                    return if (store.pending(account, 1).isEmpty()) Result.success() else Result.retry()
                }
            }
            return Result.retry()
        } catch (error: IronFailure) {
            return if (error.status == 429 || error.status >= 500) Result.retry() else Result.failure()
        } catch (_: IOException) {
            return Result.retry()
        }
    }

    companion object {
        private fun tag(accountId: String) = "iron-sync:$accountId"
        private val network = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

        fun enqueue(context: Context, accountId: String) {
            val request = OneTimeWorkRequestBuilder<IronSyncWorker>()
                .setConstraints(network)
                .setInputData(workDataOf("accountId" to accountId))
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(tag(accountId), ExistingWorkPolicy.APPEND_OR_REPLACE, request)
        }

        fun periodic(context: Context, accountId: String) {
            val request = PeriodicWorkRequestBuilder<IronSyncWorker>(15, TimeUnit.MINUTES)
                .setConstraints(network).setInputData(workDataOf("accountId" to accountId)).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(tag(accountId) + ":poll",
                ExistingPeriodicWorkPolicy.KEEP, request)
        }

        fun cancel(context: Context, accountId: String) {
            WorkManager.getInstance(context).cancelUniqueWork(tag(accountId))
            WorkManager.getInstance(context).cancelUniqueWork(tag(accountId) + ":poll")
        }
    }
}
