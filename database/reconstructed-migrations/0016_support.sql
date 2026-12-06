-- Reconstructed from the deployed schema for offline verification.

CREATE TABLE support_requests (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 subject TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL, closed_at INTEGER
);

CREATE INDEX support_requests_owner ON support_requests(user_id,created_at DESC);

CREATE INDEX support_requests_open ON support_requests(closed_at,created_at);
