CREATE TABLE mobile_sessions (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 device TEXT NOT NULL, access_hash TEXT NOT NULL UNIQUE, refresh_hash TEXT NOT NULL UNIQUE,
 access_expires_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, last_used_at INTEGER NOT NULL,
 revoked_at INTEGER
);
CREATE INDEX mobile_sessions_user ON mobile_sessions(user_id);
CREATE INDEX mobile_sessions_expiry ON mobile_sessions(expires_at);
CREATE TABLE mobile_used_refresh (
 hash TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES mobile_sessions(id) ON DELETE CASCADE
);
