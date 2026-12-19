-- IRON ATHLETE 1.0.0 cabinet: extended athlete profile, workout
-- subjective effort/notes, nutrition amount and water tracking,
-- private physical measurements with owner-only progress photos.

ALTER TABLE athlete_profiles ADD COLUMN height_cm INTEGER CHECK (height_cm IS NULL OR height_cm BETWEEN 50 AND 250);
ALTER TABLE athlete_profiles ADD COLUMN target_weight_g INTEGER CHECK (target_weight_g IS NULL OR target_weight_g BETWEEN 20000 AND 500000);
ALTER TABLE athlete_profiles ADD COLUMN space TEXT CHECK (space IS NULL OR space IN ('small','medium','large'));
ALTER TABLE athlete_profiles ADD COLUMN units TEXT NOT NULL DEFAULT 'metric' CHECK (units IN ('metric','imperial'));

ALTER TABLE workouts ADD COLUMN rpe INTEGER CHECK (rpe IS NULL OR rpe BETWEEN 1 AND 10);
ALTER TABLE workouts ADD COLUMN notes TEXT CHECK (notes IS NULL OR length(notes) <= 500);

ALTER TABLE nutrition_entries ADD COLUMN amount_g INTEGER CHECK (amount_g IS NULL OR amount_g BETWEEN 0 AND 100000);
ALTER TABLE nutrition_entries ADD COLUMN is_water INTEGER NOT NULL DEFAULT 0 CHECK (is_water IN (0,1));

CREATE TABLE athlete_measurements (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 day TEXT NOT NULL,
 weight_g INTEGER CHECK (weight_g IS NULL OR weight_g BETWEEN 20000 AND 500000),
 waist_mm INTEGER CHECK (waist_mm IS NULL OR waist_mm BETWEEN 300 AND 3000),
 chest_mm INTEGER CHECK (chest_mm IS NULL OR chest_mm BETWEEN 300 AND 3000),
 hips_mm INTEGER CHECK (hips_mm IS NULL OR hips_mm BETWEEN 300 AND 3000),
 note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 300),
 photo_data TEXT CHECK (photo_data IS NULL OR length(photo_data) <= 220000),
 created_at INTEGER NOT NULL
);
CREATE INDEX athlete_measurements_user_day ON athlete_measurements(user_id, day DESC, created_at DESC);
