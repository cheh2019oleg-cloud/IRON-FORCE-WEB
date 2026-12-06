CREATE TABLE habits (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 70), created_at INTEGER NOT NULL
);
CREATE INDEX habits_owner ON habits(user_id,created_at);
CREATE TABLE habit_days (
 habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE, day TEXT NOT NULL,
 PRIMARY KEY(habit_id,day)
);
