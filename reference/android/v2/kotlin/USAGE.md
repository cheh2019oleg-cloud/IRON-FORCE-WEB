# Kotlin reference

Compile check used Kotlin 2.1.21, Android API 35, WorkManager 2.9.1 and Coroutines 1.8.1. You can adapt it to your existing Room store and dependency versions.

```kotlin
val session = host.ironApi.login(email, password, "Android")
host.ironVault(session.accountId).save(session)
// Set session.accountId as the active account using your App state.
IronSyncWorker.enqueue(context, session.accountId)
IronSyncWorker.periodic(context, session.accountId)
```

For a new workout, store a JSON payload in the outbox. The store assigns a stable UUID, and the worker adds it to the request. Call enqueue after the local transaction completes.

```kotlin
val id = UUID.randomUUID().toString()
val payload = JSONObject()
    .put("entity", "workout").put("id", id).put("baseVersion", 0L)
    .put("action", "upsert")
    .put("data", JSONObject().put("title", title).put("date", date).put("minutes", minutes))
store.queue(accountId, payload)
IronSyncWorker.enqueue(context, accountId)
```

For conflict resolution, show the saved blocked operation and the current server mirror. If the user wants to keep the local edit, use a new operation ID and the current revision. Delete the blocked local operation only after the replacement is saved. Exclude session preferences, sync cache and outbox from Android backup when the host app defines its data-extraction rules.
