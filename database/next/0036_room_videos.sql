-- IRON VIDEO ROOM (FINAL STABILIZATION supplement): YouTube Unlisted metadata
-- only. No video files are stored; the YouTube video stays on the coach's
-- channel and is embedded via youtube-nocookie.com after a user action.

CREATE TABLE room_videos (
 id TEXT PRIMARY KEY,
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 youtube_id TEXT NOT NULL CHECK(length(youtube_id) = 11 AND youtube_id NOT GLOB '*[^A-Za-z0-9_-]*'),
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 200),
 description TEXT NOT NULL DEFAULT '' CHECK(length(description) <= 2000),
 category TEXT NOT NULL DEFAULT '' CHECK(length(category) <= 60),
 duration_sec INTEGER CHECK(duration_sec IS NULL OR (duration_sec >= 0 AND duration_sec <= 86400)),
 pinned INTEGER NOT NULL DEFAULT 0 CHECK(pinned IN (0, 1)),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE INDEX room_videos_room ON room_videos(room_id, pinned DESC, created_at DESC);
