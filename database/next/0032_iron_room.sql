-- IRON ROOM FINAL 1.0.0: personal trainer sport spaces on top of the
-- existing rooms/room_members/room_sessions/room_coach_consents tables.
-- Adds per-room presentation profiles with personal slugs, expiring and
-- limited invite links (codes stored only as SHA-256 hashes), join
-- requests for approval/discoverable rooms, room-scoped roles and
-- membership status history, explicit room blocks, a sports materials
-- library, an audit log for critical actions, and pinned room feed posts.
-- Legacy membership stays in room_members (insert/delete), so legacy
-- ROOM/COACH access checks keep working unchanged; leaving, removal or
-- blocking deletes the membership row and is recorded in
-- room_memberships_meta / room_blocks.

ALTER TABLE community_posts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0,1));

CREATE TABLE room_center_profiles (
 room_id TEXT PRIMARY KEY REFERENCES rooms(id) ON DELETE CASCADE,
 slug TEXT NOT NULL UNIQUE CHECK(length(slug) BETWEEN 3 AND 60),
 access_mode TEXT NOT NULL DEFAULT 'private' CHECK(access_mode IN ('private','approval','discoverable')),
 rules TEXT NOT NULL DEFAULT '' CHECK(length(rules) <= 1000),
 welcome_message TEXT NOT NULL DEFAULT '' CHECK(length(welcome_message) <= 600),
 contacts TEXT NOT NULL DEFAULT '' CHECK(length(contacts) <= 300),
 logo_data TEXT CHECK(logo_data IS NULL OR length(logo_data) <= 262144),
 cover_data TEXT CHECK(cover_data IS NULL OR length(cover_data) <= 262144),
 updated_at INTEGER NOT NULL
);

CREATE TABLE room_invite_links (
 id TEXT PRIMARY KEY,
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 code_hash TEXT NOT NULL UNIQUE,
 label TEXT NOT NULL DEFAULT '' CHECK(length(label) <= 80),
 expires_at INTEGER,
 max_uses INTEGER CHECK(max_uses IS NULL OR max_uses BETWEEN 1 AND 10000),
 used_count INTEGER NOT NULL DEFAULT 0,
 revoked_at INTEGER,
 created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL
);
CREATE INDEX room_invites_room ON room_invite_links(room_id, created_at DESC);

CREATE TABLE room_join_requests (
 id TEXT PRIMARY KEY,
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','cancelled')),
 source TEXT NOT NULL DEFAULT 'invite' CHECK(source IN ('invite','discoverable','coach')),
 invite_id TEXT REFERENCES room_invite_links(id) ON DELETE SET NULL,
 note TEXT NOT NULL DEFAULT '' CHECK(length(note) <= 300),
 created_at INTEGER NOT NULL,
 decided_at INTEGER,
 decided_by TEXT REFERENCES users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX room_join_pending ON room_join_requests(room_id, user_id) WHERE status = 'pending';
CREATE INDEX room_join_room ON room_join_requests(room_id, status, created_at);

CREATE TABLE room_memberships_meta (
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL DEFAULT 'athlete' CHECK(role IN ('owner','coach','assistant','athlete')),
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','left','removed','blocked')),
 joined_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(room_id, user_id)
);

CREATE TABLE room_blocks (
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 blocked_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 reason TEXT NOT NULL DEFAULT '' CHECK(length(reason) <= 300),
 created_at INTEGER NOT NULL,
 PRIMARY KEY(room_id, user_id)
);

CREATE TABLE room_materials (
 id TEXT PRIMARY KEY,
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('guide','instruction','exercise','complex','recovery','photo','link','program','tip')),
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
 body TEXT NOT NULL DEFAULT '' CHECK(length(body) <= 4000),
 category TEXT NOT NULL DEFAULT '' CHECK(length(category) <= 60),
 url TEXT NOT NULL DEFAULT '' CHECK(length(url) <= 500),
 exercise_id TEXT NOT NULL DEFAULT '' CHECK(length(exercise_id) <= 60),
 program_id TEXT REFERENCES coach_programs(id) ON DELETE SET NULL,
 photo_data TEXT CHECK(photo_data IS NULL OR length(photo_data) <= 262144),
 pinned INTEGER NOT NULL DEFAULT 0 CHECK(pinned IN (0,1)),
 archived_at INTEGER,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE INDEX room_materials_room ON room_materials(room_id, pinned DESC, created_at DESC);

CREATE TABLE room_audit_log (
 id TEXT PRIMARY KEY,
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 action TEXT NOT NULL CHECK(length(action) BETWEEN 1 AND 60),
 target_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 details TEXT NOT NULL DEFAULT '' CHECK(length(details) <= 300),
 created_at INTEGER NOT NULL
);
CREATE INDEX room_audit_room ON room_audit_log(room_id, created_at DESC);
