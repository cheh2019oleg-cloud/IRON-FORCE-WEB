CREATE TABLE athlete_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 goal TEXT NOT NULL CHECK(goal IN ('strength','mobility','conditioning')),
 level TEXT NOT NULL CHECK(level IN ('beginner','intermediate')),
 equipment TEXT NOT NULL CHECK(equipment IN ('bodyweight','dumbbells'))
);
CREATE TABLE training_plans (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL, items TEXT NOT NULL CHECK(json_valid(items)), created_at INTEGER NOT NULL
);
CREATE INDEX training_plans_owner ON training_plans(owner_id,created_at DESC);
CREATE TABLE plan_assignments (
 id TEXT PRIMARY KEY, athlete_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 title TEXT NOT NULL, items TEXT NOT NULL CHECK(json_valid(items)), created_at INTEGER NOT NULL
);
CREATE INDEX assignment_athlete ON plan_assignments(athlete_id,created_at DESC);
CREATE INDEX assignment_coach ON plan_assignments(coach_id,created_at DESC);
ALTER TABLE workouts ADD COLUMN source_id TEXT;
CREATE UNIQUE INDEX workouts_source_day ON workouts(user_id, source_id, completed_on) WHERE source_id IS NOT NULL;
