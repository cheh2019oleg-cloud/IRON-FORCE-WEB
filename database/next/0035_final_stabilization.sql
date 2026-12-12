-- FINAL STABILIZATION 1.0.0 (point fixes, additive/rebuild-safe):
-- 1) ADMIN CENTER cabinet unlock sessions live in their own table so a
--    password-only cabinet session can never satisfy legacy owner endpoints
--    that require a TOTP-backed admin_sessions row.
-- 2) workout_sets gains duration_sec so timed exercises no longer store
--    seconds in reps (reps CHECK relaxed to 0..200 via table rebuild;
--    existing rows keep their values, duration_sec defaults to 0).

CREATE TABLE admin_cabinet_sessions (
 session_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL
);

CREATE INDEX admin_cabinet_sessions_expires ON admin_cabinet_sessions(expires_at);

CREATE TABLE workout_sets_new (
 id TEXT PRIMARY KEY, workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
 exercise_id TEXT NOT NULL, reps INTEGER NOT NULL CHECK(reps BETWEEN 0 AND 200),
 weight_grams INTEGER NOT NULL CHECK(weight_grams BETWEEN 0 AND 1000000),
 created_at INTEGER NOT NULL,
 duration_sec INTEGER NOT NULL DEFAULT 0 CHECK(duration_sec BETWEEN 0 AND 3600)
);

INSERT INTO workout_sets_new(id,workout_id,exercise_id,reps,weight_grams,created_at,duration_sec)
SELECT id,workout_id,exercise_id,reps,weight_grams,created_at,0 FROM workout_sets;

DROP TRIGGER IF EXISTS sync_workout_sets_insert;
DROP TRIGGER IF EXISTS sync_workout_sets_update;
DROP TRIGGER IF EXISTS sync_workout_sets_delete;
DROP TRIGGER IF EXISTS sync_workout_sets_cleanup;

DROP TABLE workout_sets;

ALTER TABLE workout_sets_new RENAME TO workout_sets;

CREATE INDEX workout_sets_workout ON workout_sets(workout_id,created_at,id);

CREATE UNIQUE INDEX workout_set_identity ON workout_sets(id,workout_id);

CREATE TRIGGER sync_workout_sets_insert AFTER INSERT ON workout_sets BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT w.user_id,'workoutSet',NEW.workout_id||':'||NEW.id,
 json_object('workoutId',NEW.workout_id,'exerciseId',NEW.exercise_id,'reps',NEW.reps,'weightGrams',NEW.weight_grams,'durationSec',NEW.duration_sec,'createdAt',NEW.created_at)
 FROM workouts w WHERE w.id=NEW.workout_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_workout_sets_update AFTER UPDATE ON workout_sets BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT w.user_id,'workoutSet',NEW.workout_id||':'||NEW.id,
 json_object('workoutId',NEW.workout_id,'exerciseId',NEW.exercise_id,'reps',NEW.reps,'weightGrams',NEW.weight_grams,'durationSec',NEW.duration_sec,'createdAt',NEW.created_at)
 FROM workouts w WHERE w.id=NEW.workout_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_workout_sets_delete AFTER DELETE ON workout_sets BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data) SELECT w.user_id,'workoutSet',OLD.workout_id||':'||OLD.id,NULL
 FROM workouts w WHERE w.id=OLD.workout_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_workout_sets_cleanup BEFORE DELETE ON workouts BEGIN
 DELETE FROM workout_sets WHERE workout_id=OLD.id;
END;

-- 3) Granular per-admin permissions (explicit JSON list; default none) and
--    temporary suspension of a grant without revoking it.
ALTER TABLE admin_grants ADD COLUMN permissions TEXT NOT NULL DEFAULT '[]';
ALTER TABLE admin_grants ADD COLUMN suspended_at INTEGER;

-- 4) Per-admin TOTP secrets for delegated admins, encrypted at rest with the
--    deployment key (IRON_TOTP_ENCRYPTION_KEY). The owner keeps the existing
--    IRON_ADMIN_TOTP_SECRET authenticator secret unchanged.
CREATE TABLE admin_totp_secrets (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 secret_enc TEXT NOT NULL, confirmed_at INTEGER, created_at INTEGER NOT NULL
);

-- 5) Forced password change on first login (new OWNER account).
ALTER TABLE account_settings ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0,1));
