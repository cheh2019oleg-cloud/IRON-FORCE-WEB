CREATE TABLE account_suspensions (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL
);
