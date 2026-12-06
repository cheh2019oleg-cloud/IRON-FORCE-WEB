-- Reconstructed from the deployed schema for offline verification.

CREATE TABLE room_sessions (
 id TEXT PRIMARY KEY,
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
 starts_at INTEGER NOT NULL,
 duration_minutes INTEGER NOT NULL CHECK(duration_minutes BETWEEN 10 AND 240),
 cancelled_at INTEGER
);

CREATE INDEX room_sessions_schedule ON room_sessions(room_id,starts_at,id);

CREATE TABLE room_attendance (
 session_id TEXT NOT NULL REFERENCES room_sessions(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 status TEXT NOT NULL CHECK(status IN ('present','absent','excused')),
 recorded_at INTEGER NOT NULL,
 PRIMARY KEY(session_id,user_id)
);

CREATE TABLE room_coach_consents (
 room_id TEXT NOT NULL,
 user_id TEXT NOT NULL,
 granted_at INTEGER NOT NULL,
 PRIMARY KEY(room_id,user_id),
 FOREIGN KEY(room_id,user_id) REFERENCES room_members(room_id,user_id) ON DELETE CASCADE
);
