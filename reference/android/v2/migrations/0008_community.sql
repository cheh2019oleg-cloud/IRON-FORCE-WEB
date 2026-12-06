CREATE TABLE community_posts (
 id TEXT PRIMARY KEY, author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 room_id TEXT REFERENCES rooms(id) ON DELETE CASCADE, body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 600),
 created_at INTEGER NOT NULL, hidden_at INTEGER
);
CREATE INDEX community_posts_feed ON community_posts(room_id,created_at DESC);
CREATE TABLE post_reactions (
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(post_id,user_id)
);
CREATE TABLE post_reports (
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 reason TEXT NOT NULL, created_at INTEGER NOT NULL, reviewed_at INTEGER,
 PRIMARY KEY(post_id,reporter_id)
);
CREATE TABLE community_events (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('arena','eco')), title TEXT NOT NULL, description TEXT NOT NULL,
 event_day TEXT NOT NULL, archived_at INTEGER
);
CREATE INDEX community_events_kind ON community_events(kind,event_day);
CREATE TABLE event_entries (
 event_id TEXT NOT NULL REFERENCES community_events(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(event_id,user_id)
);
CREATE TABLE eco_activities (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 activity TEXT NOT NULL CHECK(activity IN ('walk','cycle','plogging','volunteer')),
 activity_day TEXT NOT NULL, minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 600)
);
CREATE INDEX eco_activities_owner ON eco_activities(user_id,activity_day DESC);
CREATE TABLE admin_sessions (
 session_hash TEXT PRIMARY KEY REFERENCES sessions(token_hash) ON DELETE CASCADE, expires_at INTEGER NOT NULL
);
CREATE TABLE admin_totp_steps (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, last_step INTEGER NOT NULL
);
CREATE TABLE admin_audit (
 id TEXT PRIMARY KEY, actor_id TEXT NOT NULL REFERENCES users(id), action TEXT NOT NULL,
 target_id TEXT NOT NULL, created_at INTEGER NOT NULL
);
