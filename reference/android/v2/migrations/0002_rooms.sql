CREATE TABLE rooms (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL, description TEXT NOT NULL, invite TEXT NOT NULL UNIQUE
);
CREATE INDEX rooms_owner ON rooms(owner_id);
CREATE TABLE room_members (
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 PRIMARY KEY (room_id,user_id)
);
CREATE INDEX room_members_user ON room_members(user_id);
