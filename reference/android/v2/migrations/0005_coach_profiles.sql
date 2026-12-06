CREATE TABLE coach_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 specialty TEXT NOT NULL CHECK(length(specialty)<=100),
 bio TEXT NOT NULL CHECK(length(bio)<=500)
);
