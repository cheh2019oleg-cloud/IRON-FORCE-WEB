-- IRON SOCIAL 1.0.0: post kinds and voluntary ecosystem sources, threaded
-- comments, capped D1 photos, social profiles, follows, blocks, saved posts,
-- private conversations, notifications with preferences, profile/message
-- reports for the existing admin infrastructure, and DB rate limiting.
-- IRON WILL data is never referenced here; no weight, medical, nutrition or
-- progress-photo data is copied from other modules.

ALTER TABLE community_posts ADD COLUMN kind TEXT NOT NULL DEFAULT 'post' CHECK (kind IN ('post','result','workout','record','tip','motivation','question','achievement'));
ALTER TABLE community_posts ADD COLUMN source TEXT NOT NULL DEFAULT '' CHECK (source IN ('','athlete','zero','arena','eco'));
ALTER TABLE community_posts ADD COLUMN source_ref TEXT NOT NULL DEFAULT '' CHECK (length(source_ref) <= 80);
CREATE INDEX social_posts_feed ON community_posts(created_at DESC, id DESC) WHERE room_id IS NULL AND hidden_at IS NULL;
CREATE INDEX social_posts_author ON community_posts(author_id, created_at DESC, id DESC) WHERE room_id IS NULL AND hidden_at IS NULL;

ALTER TABLE community_comments ADD COLUMN parent_id TEXT REFERENCES community_comments(id) ON DELETE CASCADE;
CREATE INDEX social_comments_parent ON community_comments(post_id, parent_id, created_at, id);

CREATE TABLE IF NOT EXISTS social_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 bio TEXT NOT NULL DEFAULT '' CHECK (length(bio) <= 500),
 interests TEXT NOT NULL DEFAULT '' CHECK (length(interests) <= 300),
 visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','followers','private')),
 avatar_data TEXT CHECK (avatar_data IS NULL OR length(avatar_data) <= 140000),
 updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS social_follows (
 follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 followee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (follower_id, followee_id),
 CHECK (follower_id <> followee_id)
);
CREATE INDEX social_follows_followee ON social_follows(followee_id, created_at DESC);

CREATE TABLE IF NOT EXISTS social_blocks (
 blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (blocker_id, blocked_id),
 CHECK (blocker_id <> blocked_id)
);

CREATE TABLE IF NOT EXISTS social_saved (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (user_id, post_id)
);
CREATE INDEX social_saved_user ON social_saved(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS post_images (
 post_id TEXT PRIMARY KEY REFERENCES community_posts(id) ON DELETE CASCADE,
 data TEXT NOT NULL CHECK (length(data) <= 262144),
 created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS social_conversations (
 id TEXT PRIMARY KEY,
 user_a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 user_b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 UNIQUE (user_a, user_b),
 CHECK (user_a < user_b)
);
CREATE INDEX social_conversations_a ON social_conversations(user_a, updated_at DESC);
CREATE INDEX social_conversations_b ON social_conversations(user_b, updated_at DESC);

CREATE TABLE IF NOT EXISTS social_messages (
 id TEXT PRIMARY KEY,
 conversation_id TEXT NOT NULL REFERENCES social_conversations(id) ON DELETE CASCADE,
 sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
 created_at INTEGER NOT NULL,
 read_at INTEGER
);
CREATE INDEX social_messages_thread ON social_messages(conversation_id, created_at, id);

CREATE TABLE IF NOT EXISTS social_notifications (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 type TEXT NOT NULL CHECK (type IN ('follow','reaction','comment','reply','message','event','moderation')),
 target_type TEXT NOT NULL DEFAULT '',
 target_id TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL,
 read_at INTEGER
);
CREATE INDEX social_notifications_user ON social_notifications(user_id, created_at DESC, id DESC);
CREATE INDEX social_notifications_unread ON social_notifications(user_id, read_at, created_at DESC);

CREATE TABLE IF NOT EXISTS social_reports (
 id TEXT PRIMARY KEY,
 reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 target_type TEXT NOT NULL CHECK (target_type IN ('profile','message')),
 target_id TEXT NOT NULL,
 category TEXT NOT NULL CHECK (category IN ('harassment','spam','fraud','dangerous','privacy','inappropriate','other')),
 reason TEXT NOT NULL DEFAULT '' CHECK (length(reason) <= 240),
 created_at INTEGER NOT NULL,
 reviewed_at INTEGER
);
CREATE INDEX social_reports_pending ON social_reports(created_at) WHERE reviewed_at IS NULL;

CREATE TABLE IF NOT EXISTS social_prefs (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 prefs TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(prefs))
);

CREATE TABLE IF NOT EXISTS social_limits (
 bucket TEXT PRIMARY KEY,
 n INTEGER NOT NULL,
 reset_at INTEGER NOT NULL
);
