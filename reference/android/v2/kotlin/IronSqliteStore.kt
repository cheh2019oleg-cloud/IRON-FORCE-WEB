package ua.ironforce.integration

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.util.UUID

/** Reference store. Work can implement IronSyncStore in its existing Room database instead. */
class IronSqliteStore(context: Context) :
    SQLiteOpenHelper(context.applicationContext, "iron-force-sync-v2.db", null, 1), IronSyncStore {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("CREATE TABLE cursor_state (account TEXT PRIMARY KEY, position INTEGER NOT NULL)")
        db.execSQL("""CREATE TABLE mirror (
          account TEXT NOT NULL, entity TEXT NOT NULL, id TEXT NOT NULL,
          revision INTEGER NOT NULL, deleted INTEGER NOT NULL, payload TEXT,
          PRIMARY KEY(account,entity,id))""")
        db.execSQL("""CREATE TABLE outbox (
          account TEXT NOT NULL, op_id TEXT NOT NULL, payload TEXT NOT NULL, queued INTEGER NOT NULL,
          blocked TEXT, PRIMARY KEY(account,op_id))""")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        error("Apply an explicit sync-store migration")
    }

    suspend fun queue(account: String, payload: JSONObject): String = withContext(Dispatchers.IO) {
        val id = UUID.randomUUID().toString()
        writableDatabase.insertOrThrow("outbox", null, ContentValues().apply {
            put("account", account); put("op_id", id); put("payload", payload.toString())
            put("queued", System.currentTimeMillis())
        })
        id
    }

    override suspend fun pending(accountId: String, limit: Int) = withContext(Dispatchers.IO) {
        readableDatabase.rawQuery("""SELECT op_id,payload FROM outbox WHERE account=?
            AND blocked IS NULL ORDER BY queued,rowid LIMIT ?""", arrayOf(accountId, limit.toString()))
            .use { rows -> buildList {
                while (rows.moveToNext()) add(PendingIronOperation(rows.getString(0), JSONObject(rows.getString(1))))
            } }
    }

    override suspend fun ack(accountId: String, operationId: String, revision: Long) {
        withContext(Dispatchers.IO) {
            require(revision > 0)
            writableDatabase.delete("outbox", "account=? AND op_id=?", arrayOf(accountId, operationId))
        }
    }

    override suspend fun block(accountId: String, operationId: String, reason: String) {
        withContext(Dispatchers.IO) {
            writableDatabase.update("outbox", ContentValues().apply { put("blocked", reason) },
                "account=? AND op_id=?", arrayOf(accountId, operationId))
        }
    }

    private fun position(db: SQLiteDatabase, account: String): Long =
        db.rawQuery("SELECT position FROM cursor_state WHERE account=?", arrayOf(account)).use {
            if (it.moveToFirst()) it.getLong(0) else 0L
        }

    override suspend fun cursor(accountId: String) = withContext(Dispatchers.IO) {
        position(readableDatabase, accountId)
    }

    override suspend fun applyPage(accountId: String, expectedCursor: Long, page: JSONObject) =
        withContext(Dispatchers.IO) {
            val db = writableDatabase
            db.beginTransaction()
            try {
                if (position(db, accountId) != expectedCursor) return@withContext false
                val rows = page.getJSONArray("changes")
                var last = expectedCursor
                for (index in 0 until rows.length()) {
                    val row = rows.getJSONObject(index)
                    val revision = row.getLong("version")
                    require(revision > last)
                    last = revision
                    val deleted = row.getBoolean("deleted")
                    check(db.insertWithOnConflict("mirror", null, ContentValues().apply {
                        put("account", accountId); put("entity", row.getString("entity"))
                        put("id", row.getString("id")); put("revision", revision)
                        put("deleted", if (deleted) 1 else 0)
                        if (deleted) putNull("payload") else put("payload", row.getJSONObject("data").toString())
                    }, SQLiteDatabase.CONFLICT_REPLACE) != -1L)
                }
                require(last == page.getLong("cursor"))
                check(db.insertWithOnConflict("cursor_state", null, ContentValues().apply {
                    put("account", accountId); put("position", last)
                }, SQLiteDatabase.CONFLICT_REPLACE) != -1L)
                db.setTransactionSuccessful()
                true
            } finally { db.endTransaction() }
        }

    suspend fun eraseAccount(account: String) = withContext(Dispatchers.IO) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            for (table in listOf("cursor_state", "mirror", "outbox")) db.delete(table, "account=?", arrayOf(account))
            db.setTransactionSuccessful()
        } finally { db.endTransaction() }
    }
}
