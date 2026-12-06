-- Reconstructed from the deployed schema for offline verification.

CREATE TABLE community_comments (
 id TEXT PRIMARY KEY,
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 500),
 created_at INTEGER NOT NULL
, hidden_at INTEGER);

CREATE INDEX comments_thread ON community_comments(post_id,created_at DESC,id);

CREATE TABLE comment_reports (
 comment_id TEXT NOT NULL REFERENCES community_comments(id) ON DELETE CASCADE,
 reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 reason TEXT NOT NULL CHECK(length(reason) BETWEEN 1 AND 240),
 created_at INTEGER NOT NULL,
 reviewed_at INTEGER,
 PRIMARY KEY(comment_id,reporter_id)
);

CREATE INDEX comment_reports_pending ON comment_reports(created_at) WHERE reviewed_at IS NULL;
