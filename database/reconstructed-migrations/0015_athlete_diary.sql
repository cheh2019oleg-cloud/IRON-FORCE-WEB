-- Reconstructed from the deployed schema for offline verification.

CREATE TABLE workout_sets (
 id TEXT PRIMARY KEY, workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
 exercise_id TEXT NOT NULL, reps INTEGER NOT NULL CHECK(reps BETWEEN 1 AND 200),
 weight_grams INTEGER NOT NULL CHECK(weight_grams BETWEEN 0 AND 1000000),
 created_at INTEGER NOT NULL
);

CREATE INDEX workout_sets_workout ON workout_sets(workout_id,created_at,id);

CREATE TABLE nutrition_entries (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 day TEXT NOT NULL, title TEXT NOT NULL, kcal INTEGER NOT NULL CHECK(kcal BETWEEN 0 AND 20000),
 protein_g INTEGER NOT NULL CHECK(protein_g BETWEEN 0 AND 2000),
 carbs_g INTEGER NOT NULL CHECK(carbs_g BETWEEN 0 AND 2000),
 fat_g INTEGER NOT NULL CHECK(fat_g BETWEEN 0 AND 2000), created_at INTEGER NOT NULL
);

CREATE INDEX nutrition_owner_day ON nutrition_entries(user_id,day,created_at);
