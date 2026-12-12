PRAGMA foreign_keys=ON;

CREATE TABLE "d1_migrations"(
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		name       TEXT UNIQUE,
		applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE users (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
 password_hash TEXT NOT NULL, salt TEXT NOT NULL,
 role TEXT NOT NULL CHECK (role IN ('athlete','coach'))
);

CREATE TABLE sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);

CREATE INDEX sessions_user ON sessions(user_id);

CREATE INDEX sessions_expires ON sessions(expires_at);

CREATE TABLE workouts (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL, minutes INTEGER NOT NULL CHECK (minutes BETWEEN 1 AND 600),
 completed_on TEXT NOT NULL, created_at INTEGER NOT NULL
, source_id TEXT, rpe INTEGER CHECK (rpe IS NULL OR rpe BETWEEN 1 AND 10),
 notes TEXT CHECK (notes IS NULL OR length(notes) <= 500));

CREATE INDEX workouts_user ON workouts(user_id, completed_on DESC, created_at DESC);

CREATE TABLE rooms (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL, description TEXT NOT NULL, invite TEXT NOT NULL UNIQUE
, accent TEXT NOT NULL DEFAULT 'orange' CHECK (accent IN ('orange','green','blue')), admission_paused INTEGER NOT NULL DEFAULT 0 CHECK(admission_paused IN (0,1)));

CREATE INDEX rooms_owner ON rooms(owner_id);

CREATE TABLE room_members (
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 PRIMARY KEY (room_id,user_id)
);

CREATE INDEX room_members_user ON room_members(user_id);

CREATE TABLE auth_budget (
 bucket TEXT PRIMARY KEY, attempts INTEGER NOT NULL,
 expires_at INTEGER NOT NULL
);

CREATE INDEX auth_budget_expires ON auth_budget(expires_at);

CREATE TABLE habits (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 70), created_at INTEGER NOT NULL,
 kind TEXT NOT NULL DEFAULT 'good' CHECK (kind IN ('bad','good')),
 category TEXT NOT NULL DEFAULT 'custom' CHECK (category IN ('smoking','ecig','nicotine','alcohol','energy','gambling','social','phone','sleep_bad','procrastination','training','morning','walks','sleep','water','food','reading','learning','planning','rest','development','custom')),
 start_day TEXT,
 goal_text TEXT NOT NULL DEFAULT '' CHECK (length(goal_text) <= 200),
 initial_freq INTEGER CHECK (initial_freq IS NULL OR initial_freq BETWEEN 0 AND 1000),
 mode TEXT NOT NULL DEFAULT 'build' CHECK (mode IN ('quit','reduce','build')),
 motivation TEXT NOT NULL DEFAULT '' CHECK (length(motivation) <= 300),
 reminder_time TEXT CHECK (reminder_time IS NULL OR length(reminder_time) = 5),
 archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0,1)),
 cigarettes_per_day INTEGER CHECK (cigarettes_per_day IS NULL OR cigarettes_per_day BETWEEN 0 AND 200),
 price_per_pack_cents INTEGER CHECK (price_per_pack_cents IS NULL OR price_per_pack_cents BETWEEN 0 AND 1000000),
 cigarettes_per_pack INTEGER CHECK (cigarettes_per_pack IS NULL OR cigarettes_per_pack BETWEEN 1 AND 100),
 last_smoked_at INTEGER,
 daily_target INTEGER CHECK (daily_target IS NULL OR daily_target BETWEEN 1 AND 10000),
 target_unit TEXT NOT NULL DEFAULT '' CHECK (length(target_unit) <= 20)
);

CREATE INDEX habits_owner ON habits(user_id,created_at);

CREATE TABLE will_relapses (
 id TEXT PRIMARY KEY,
 habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 day TEXT NOT NULL,
 note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 300),
 created_at INTEGER NOT NULL
);
CREATE INDEX will_relapses_habit_day ON will_relapses(habit_id, day);
CREATE INDEX will_relapses_user_day ON will_relapses(user_id, day DESC);

CREATE TABLE will_diary_entries (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 day TEXT NOT NULL,
 mood INTEGER CHECK (mood IS NULL OR mood BETWEEN 0 AND 100),
 wellbeing INTEGER CHECK (wellbeing IS NULL OR wellbeing BETWEEN 0 AND 100),
 stress INTEGER CHECK (stress IS NULL OR stress BETWEEN 0 AND 100),
 motivation INTEGER CHECK (motivation IS NULL OR motivation BETWEEN 0 AND 100),
 craving INTEGER CHECK (craving IS NULL OR craving BETWEEN 0 AND 100),
 triggers TEXT NOT NULL DEFAULT '' CHECK (length(triggers) <= 500),
 notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= 1500),
 wins TEXT NOT NULL DEFAULT '' CHECK (length(wins) <= 800),
 difficulties TEXT NOT NULL DEFAULT '' CHECK (length(difficulties) <= 800),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 UNIQUE(user_id, day)
);
CREATE INDEX will_diary_user_day ON will_diary_entries(user_id, day DESC);

CREATE TABLE will_goals (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
 period_days INTEGER NOT NULL CHECK (period_days BETWEEN 1 AND 3650),
 criteria TEXT NOT NULL DEFAULT '' CHECK (length(criteria) <= 500),
 steps_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(steps_json)),
 linked_habit_id TEXT REFERENCES habits(id) ON DELETE SET NULL,
 status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','done','archived')),
 start_day TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE INDEX will_goals_user ON will_goals(user_id, created_at DESC);

CREATE TABLE will_settings (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 ai_consent INTEGER NOT NULL DEFAULT 0 CHECK (ai_consent IN (0,1)),
 diary_reminder INTEGER NOT NULL DEFAULT 0 CHECK (diary_reminder IN (0,1)),
 diary_reminder_time TEXT CHECK (diary_reminder_time IS NULL OR length(diary_reminder_time) = 5),
 goal_reminder INTEGER NOT NULL DEFAULT 0 CHECK (goal_reminder IN (0,1)),
 day_close_reminder INTEGER NOT NULL DEFAULT 0 CHECK (day_close_reminder IN (0,1)),
 updated_at INTEGER NOT NULL
);

CREATE TABLE habit_days (
 habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE, day TEXT NOT NULL,
 PRIMARY KEY(habit_id,day)
);

CREATE TABLE coach_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 specialty TEXT NOT NULL CHECK(length(specialty)<=100),
 bio TEXT NOT NULL CHECK(length(bio)<=500)
);

CREATE TABLE athlete_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 goal TEXT NOT NULL CHECK(goal IN ('strength','mobility','conditioning')),
 level TEXT NOT NULL CHECK(level IN ('beginner','intermediate')),
 equipment TEXT NOT NULL CHECK(equipment IN ('bodyweight','dumbbells')),
 height_cm INTEGER CHECK (height_cm IS NULL OR height_cm BETWEEN 50 AND 250),
 target_weight_g INTEGER CHECK (target_weight_g IS NULL OR target_weight_g BETWEEN 20000 AND 500000),
 space TEXT CHECK (space IS NULL OR space IN ('small','medium','large')),
 units TEXT NOT NULL DEFAULT 'metric' CHECK (units IN ('metric','imperial'))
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

CREATE UNIQUE INDEX workouts_source_day ON workouts(user_id, source_id, completed_on) WHERE source_id IS NOT NULL;

CREATE TABLE community_posts (
 id TEXT PRIMARY KEY, author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 room_id TEXT REFERENCES rooms(id) ON DELETE CASCADE, body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 600),
 created_at INTEGER NOT NULL, hidden_at INTEGER
);

CREATE INDEX community_posts_feed ON community_posts(room_id,created_at DESC);

CREATE TABLE post_reactions (
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(post_id,user_id)
);

CREATE TABLE post_reports (
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 reason TEXT NOT NULL, created_at INTEGER NOT NULL, reviewed_at INTEGER,
 PRIMARY KEY(post_id,reporter_id)
);

CREATE TABLE community_events (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('arena','eco')), title TEXT NOT NULL, description TEXT NOT NULL,
 event_day TEXT NOT NULL, archived_at INTEGER
);

CREATE INDEX community_events_kind ON community_events(kind,event_day);

CREATE TABLE event_entries (
 event_id TEXT NOT NULL REFERENCES community_events(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(event_id,user_id)
);

CREATE TABLE eco_activities (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 activity TEXT NOT NULL CHECK(activity IN ('walk','cycle','plogging','volunteer')),
 activity_day TEXT NOT NULL, minutes INTEGER NOT NULL CHECK(minutes BETWEEN 1 AND 600)
);

CREATE INDEX eco_activities_owner ON eco_activities(user_id,activity_day DESC);

CREATE TABLE admin_sessions (
 session_hash TEXT PRIMARY KEY REFERENCES sessions(token_hash) ON DELETE CASCADE, expires_at INTEGER NOT NULL
);

CREATE TABLE admin_totp_steps (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, last_step INTEGER NOT NULL
);

CREATE TABLE admin_audit (
 id TEXT PRIMARY KEY, actor_id TEXT NOT NULL REFERENCES users(id), action TEXT NOT NULL,
 target_id TEXT NOT NULL, created_at INTEGER NOT NULL
);

CREATE TABLE account_suspensions (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL
);

CREATE TABLE mobile_sessions (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 device TEXT NOT NULL, access_hash TEXT NOT NULL UNIQUE, refresh_hash TEXT NOT NULL UNIQUE,
 access_expires_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, last_used_at INTEGER NOT NULL,
 revoked_at INTEGER
);

CREATE INDEX mobile_sessions_user ON mobile_sessions(user_id);

CREATE INDEX mobile_sessions_expiry ON mobile_sessions(expires_at);

CREATE TABLE mobile_used_refresh (
 hash TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES mobile_sessions(id) ON DELETE CASCADE
);

CREATE TABLE sync_records (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 entity TEXT NOT NULL, record_id TEXT NOT NULL, data TEXT CHECK(data IS NULL OR json_valid(data)),
 UNIQUE(user_id,entity,record_id)
);

CREATE INDEX sync_records_pull ON sync_records(user_id,seq);

CREATE TABLE sync_receipts (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 op_id TEXT NOT NULL, fingerprint TEXT NOT NULL, state TEXT NOT NULL
 CHECK(state IN ('pending','applied','conflict')), revision INTEGER,
 PRIMARY KEY(user_id,op_id)
);

CREATE TRIGGER sync_habits_child_cleanup BEFORE DELETE ON habits BEGIN
  DELETE FROM habit_days WHERE habit_id=OLD.id;
END;

CREATE TRIGGER sync_rooms_child_cleanup BEFORE DELETE ON rooms BEGIN
  DELETE FROM room_members WHERE room_id=OLD.id;
END;

CREATE TRIGGER revoke_room_assignments BEFORE DELETE ON room_members BEGIN
 DELETE FROM plan_assignments WHERE room_id=OLD.room_id AND athlete_id=OLD.user_id;
END;

CREATE TRIGGER sync_workouts_insert AFTER INSERT ON workouts BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'workout',NEW.id,json_object('title',NEW.title,'minutes',NEW.minutes,'date',NEW.completed_on,'createdAt',NEW.created_at,'sourceId',NEW.source_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_workouts_update AFTER UPDATE ON workouts BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'workout',NEW.id,json_object('title',NEW.title,'minutes',NEW.minutes,'date',NEW.completed_on,'createdAt',NEW.created_at,'sourceId',NEW.source_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_workouts_delete AFTER DELETE ON workouts BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'workout',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_training_plans_insert AFTER INSERT ON training_plans BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'plan',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_training_plans_update AFTER UPDATE ON training_plans BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'plan',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_training_plans_delete AFTER DELETE ON training_plans BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.owner_id,'plan',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_habits_insert AFTER INSERT ON habits BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'habit',NEW.id,json_object('title',NEW.title,'createdAt',NEW.created_at) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_habits_update AFTER UPDATE ON habits BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'habit',NEW.id,json_object('title',NEW.title,'createdAt',NEW.created_at) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_habits_delete AFTER DELETE ON habits BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'habit',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_athlete_profiles_insert AFTER INSERT ON athlete_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'athleteProfile',NEW.user_id,json_object('goal',NEW.goal,'level',NEW.level,'equipment',NEW.equipment) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_athlete_profiles_update AFTER UPDATE ON athlete_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'athleteProfile',NEW.user_id,json_object('goal',NEW.goal,'level',NEW.level,'equipment',NEW.equipment) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_athlete_profiles_delete AFTER DELETE ON athlete_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'athleteProfile',OLD.user_id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_coach_profiles_insert AFTER INSERT ON coach_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'coachProfile',NEW.user_id,json_object('specialty',NEW.specialty,'bio',NEW.bio) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_coach_profiles_update AFTER UPDATE ON coach_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'coachProfile',NEW.user_id,json_object('specialty',NEW.specialty,'bio',NEW.bio) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_coach_profiles_delete AFTER DELETE ON coach_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'coachProfile',OLD.user_id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_eco_activities_insert AFTER INSERT ON eco_activities BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'ecoActivity',NEW.id,json_object('activity',NEW.activity,'date',NEW.activity_day,'minutes',NEW.minutes) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_eco_activities_update AFTER UPDATE ON eco_activities BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'ecoActivity',NEW.id,json_object('activity',NEW.activity,'date',NEW.activity_day,'minutes',NEW.minutes) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_eco_activities_delete AFTER DELETE ON eco_activities BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'ecoActivity',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_plan_assignments_insert AFTER INSERT ON plan_assignments BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.athlete_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.coach_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_plan_assignments_update AFTER UPDATE ON plan_assignments BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.athlete_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.coach_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_plan_assignments_delete AFTER DELETE ON plan_assignments BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.athlete_id,'assignment',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.coach_id,'assignment',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_habit_days_insert AFTER INSERT ON habit_days BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT h.user_id,'habitDay',NEW.habit_id||':'||NEW.day,json_object('habitId',NEW.habit_id,'date',NEW.day) FROM habits h WHERE h.id=NEW.habit_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_habit_days_delete AFTER DELETE ON habit_days BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT h.user_id,'habitDay',OLD.habit_id||':'||OLD.day,NULL FROM habits h WHERE h.id=OLD.habit_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_rooms_insert AFTER INSERT ON rooms BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'room',NEW.id,json_object('title',NEW.title,'description',NEW.description,'accent',NEW.accent,'ownerId',NEW.owner_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_rooms_update AFTER UPDATE ON rooms BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'room',NEW.id,json_object('title',NEW.title,'description',NEW.description,'accent',NEW.accent,'ownerId',NEW.owner_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT m.user_id,'room',NEW.id,json_object('title',NEW.title,'description',NEW.description,'accent',NEW.accent,'ownerId',NEW.owner_id) FROM room_members m WHERE m.room_id=NEW.id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_rooms_delete AFTER DELETE ON rooms BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.owner_id,'room',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_room_members_insert AFTER INSERT ON room_members BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'room',NEW.room_id,json_object('title',r.title,'description',r.description,'accent',r.accent,'ownerId',r.owner_id) FROM rooms r WHERE r.id=NEW.room_id AND r.owner_id<>NEW.user_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_room_members_delete AFTER DELETE ON room_members BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'room',OLD.room_id,NULL FROM rooms r WHERE r.id=OLD.room_id AND r.owner_id<>OLD.user_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TABLE account_settings (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 email_verified_at INTEGER,
 searchable INTEGER NOT NULL DEFAULT 0 CHECK(searchable IN (0,1)),
 must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0,1))
);

CREATE TABLE account_links (
 hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('verify','reset')), expires_at INTEGER NOT NULL,
 used_nonce TEXT
);

CREATE INDEX account_links_owner ON account_links(user_id,kind);

CREATE INDEX account_links_expiry ON account_links(expires_at);

CREATE TRIGGER remove_account_sync_sources BEFORE DELETE ON users BEGIN
 DELETE FROM room_members WHERE user_id=OLD.id;
 DELETE FROM rooms WHERE owner_id=OLD.id;
 DELETE FROM plan_assignments WHERE athlete_id=OLD.id OR coach_id=OLD.id;
 DELETE FROM workouts WHERE user_id=OLD.id;
 DELETE FROM training_plans WHERE owner_id=OLD.id;
 DELETE FROM habits WHERE user_id=OLD.id;
 DELETE FROM athlete_profiles WHERE user_id=OLD.id;
 DELETE FROM coach_profiles WHERE user_id=OLD.id;
 DELETE FROM eco_activities WHERE user_id=OLD.id;
END;

CREATE TABLE workout_sets (
 id TEXT PRIMARY KEY, workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
 exercise_id TEXT NOT NULL, reps INTEGER NOT NULL CHECK(reps BETWEEN 0 AND 200),
 weight_grams INTEGER NOT NULL CHECK(weight_grams BETWEEN 0 AND 1000000),
 created_at INTEGER NOT NULL,
 duration_sec INTEGER NOT NULL DEFAULT 0 CHECK(duration_sec BETWEEN 0 AND 3600)
);

CREATE INDEX workout_sets_workout ON workout_sets(workout_id,created_at,id);

CREATE TABLE nutrition_entries (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 day TEXT NOT NULL, title TEXT NOT NULL, kcal INTEGER NOT NULL CHECK(kcal BETWEEN 0 AND 20000),
 protein_g INTEGER NOT NULL CHECK(protein_g BETWEEN 0 AND 2000),
 carbs_g INTEGER NOT NULL CHECK(carbs_g BETWEEN 0 AND 2000),
 fat_g INTEGER NOT NULL CHECK(fat_g BETWEEN 0 AND 2000), created_at INTEGER NOT NULL,
 amount_g INTEGER CHECK (amount_g IS NULL OR amount_g BETWEEN 0 AND 100000),
 is_water INTEGER NOT NULL DEFAULT 0 CHECK (is_water IN (0,1))
);

CREATE INDEX nutrition_owner_day ON nutrition_entries(user_id,day,created_at);

CREATE TABLE support_requests (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 subject TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL, closed_at INTEGER
);

CREATE INDEX support_requests_owner ON support_requests(user_id,created_at DESC);

CREATE INDEX support_requests_open ON support_requests(closed_at,created_at);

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

CREATE TRIGGER sync_nutrition_insert AFTER INSERT ON nutrition_entries BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data) VALUES(NEW.user_id,'nutritionEntry',NEW.id,
 json_object('date',NEW.day,'title',NEW.title,'kcal',NEW.kcal,'proteinGrams',NEW.protein_g,'carbGrams',NEW.carbs_g,'fatGrams',NEW.fat_g,'createdAt',NEW.created_at))
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_nutrition_update AFTER UPDATE ON nutrition_entries BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data) VALUES(NEW.user_id,'nutritionEntry',NEW.id,
 json_object('date',NEW.day,'title',NEW.title,'kcal',NEW.kcal,'proteinGrams',NEW.protein_g,'carbGrams',NEW.carbs_g,'fatGrams',NEW.fat_g,'createdAt',NEW.created_at))
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_nutrition_delete AFTER DELETE ON nutrition_entries BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data) SELECT OLD.user_id,'nutritionEntry',OLD.id,NULL WHERE EXISTS (SELECT 1 FROM users WHERE id=OLD.user_id)
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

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

CREATE TABLE community_comments (
 id TEXT PRIMARY KEY,
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 500),
 created_at INTEGER NOT NULL
, hidden_at INTEGER);

CREATE INDEX comments_thread ON community_comments(post_id,created_at DESC,id);

CREATE TABLE event_results (
 event_id TEXT NOT NULL,
 user_id TEXT NOT NULL,
 value INTEGER NOT NULL CHECK(value BETWEEN 1 AND 100000000),
 unit TEXT NOT NULL CHECK(unit IN ('seconds','grams')),
 state TEXT NOT NULL DEFAULT 'submitted' CHECK(state IN ('submitted','verified','rejected')),
 submitted_at INTEGER NOT NULL,
 reviewed_at INTEGER,
 PRIMARY KEY(event_id,user_id),
 FOREIGN KEY(event_id,user_id) REFERENCES event_entries(event_id,user_id) ON DELETE CASCADE
);

CREATE INDEX event_results_ranking ON event_results(event_id,state,value);

CREATE TABLE comment_reports (
 comment_id TEXT NOT NULL REFERENCES community_comments(id) ON DELETE CASCADE,
 reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 reason TEXT NOT NULL CHECK(length(reason) BETWEEN 1 AND 240),
 created_at INTEGER NOT NULL,
 reviewed_at INTEGER,
 PRIMARY KEY(comment_id,reporter_id)
);

CREATE INDEX comment_reports_pending ON comment_reports(created_at) WHERE reviewed_at IS NULL;

CREATE TRIGGER sync_event_result_insert AFTER INSERT ON event_results BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT NEW.user_id,'eventResult',NEW.event_id,
 json_object('value',NEW.value,'unit',NEW.unit,'state',NEW.state)
 FROM community_events e WHERE e.id=NEW.event_id AND e.archived_at IS NULL
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_event_result_update AFTER UPDATE ON event_results BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT NEW.user_id,'eventResult',NEW.event_id,
 json_object('value',NEW.value,'unit',NEW.unit,'state',NEW.state)
 FROM community_events e WHERE e.id=NEW.event_id AND e.archived_at IS NULL
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_event_result_delete AFTER DELETE ON event_results BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT OLD.user_id,'eventResult',OLD.event_id,NULL FROM users WHERE id=OLD.user_id
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_event_result_archive AFTER UPDATE OF archived_at ON community_events
WHEN OLD.archived_at IS NULL AND NEW.archived_at IS NOT NULL BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT r.user_id,'eventResult',r.event_id,NULL FROM event_results r WHERE r.event_id=NEW.id
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

-- IRON AI 1.0.0 (migration 0025)

CREATE TABLE ai_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 goal TEXT NOT NULL CHECK (goal IN ('strength','endurance','fitness','fatloss','return','mobility','conditioning')),
 level TEXT NOT NULL CHECK (level IN ('beginner','intermediate','advanced')),
 inventory TEXT NOT NULL CHECK (json_valid(inventory)),
 limitations TEXT NOT NULL DEFAULT '' CHECK (length(limitations) <= 500),
 days_per_week INTEGER NOT NULL DEFAULT 3 CHECK (days_per_week BETWEEN 1 AND 7),
 minutes INTEGER NOT NULL DEFAULT 30 CHECK (minutes BETWEEN 10 AND 180),
 birth_year INTEGER CHECK (birth_year IS NULL OR birth_year BETWEEN 1920 AND 2026),
 share_progress INTEGER NOT NULL DEFAULT 0 CHECK (share_progress IN (0,1)),
 updated_at INTEGER NOT NULL
);

CREATE TABLE ai_chats (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);

CREATE INDEX ai_chats_owner ON ai_chats(user_id, updated_at DESC);

CREATE TABLE ai_messages (
 id TEXT PRIMARY KEY,
 chat_id TEXT NOT NULL REFERENCES ai_chats(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK (role IN ('user','assistant')),
 content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 4000),
 created_at INTEGER NOT NULL
);

CREATE INDEX ai_messages_chat ON ai_messages(chat_id, created_at, id);

CREATE TABLE ai_programs (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
 goal TEXT NOT NULL,
 total_days INTEGER NOT NULL CHECK (total_days IN (7,30,60,90)),
 plan_json TEXT NOT NULL CHECK (json_valid(plan_json)),
 status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
 created_at INTEGER NOT NULL
);

CREATE INDEX ai_programs_owner ON ai_programs(user_id, created_at DESC);

CREATE TABLE ai_checkins (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 day TEXT NOT NULL,
 wellbeing INTEGER NOT NULL CHECK (wellbeing BETWEEN 1 AND 5),
 sleep_minutes INTEGER CHECK (sleep_minutes IS NULL OR sleep_minutes BETWEEN 0 AND 1440),
 soreness INTEGER NOT NULL DEFAULT 0 CHECK (soreness BETWEEN 0 AND 3),
 created_at INTEGER NOT NULL
);

CREATE INDEX ai_checkins_owner ON ai_checkins(user_id, day DESC);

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

ALTER TABLE community_posts ADD COLUMN kind TEXT NOT NULL DEFAULT 'post' CHECK (kind IN ('post','result','workout','record','tip','motivation','question','achievement'));
ALTER TABLE community_posts ADD COLUMN source TEXT NOT NULL DEFAULT '' CHECK (source IN ('','athlete','zero','arena','eco'));
ALTER TABLE community_posts ADD COLUMN source_ref TEXT NOT NULL DEFAULT '' CHECK (length(source_ref) <= 80);
CREATE INDEX social_posts_feed ON community_posts(created_at DESC, id DESC) WHERE room_id IS NULL AND hidden_at IS NULL;
CREATE INDEX social_posts_author ON community_posts(author_id, created_at DESC, id DESC) WHERE room_id IS NULL AND hidden_at IS NULL;

ALTER TABLE community_comments ADD COLUMN parent_id TEXT REFERENCES community_comments(id) ON DELETE CASCADE;
CREATE INDEX social_comments_parent ON community_comments(post_id, parent_id, created_at, id);

CREATE TABLE IF NOT EXISTS social_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 bio TEXT NOT NULL DEFAULT '' CHECK (length(bio) <= 500),
 interests TEXT NOT NULL DEFAULT '' CHECK (length(interests) <= 300),
 visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','followers','private')),
 avatar_data TEXT CHECK (avatar_data IS NULL OR length(avatar_data) <= 140000),
 updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS social_follows (
 follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 followee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (follower_id, followee_id),
 CHECK (follower_id <> followee_id)
);
CREATE INDEX social_follows_followee ON social_follows(followee_id, created_at DESC);

CREATE TABLE IF NOT EXISTS social_blocks (
 blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (blocker_id, blocked_id),
 CHECK (blocker_id <> blocked_id)
);

CREATE TABLE IF NOT EXISTS social_saved (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (user_id, post_id)
);
CREATE INDEX social_saved_user ON social_saved(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS post_images (
 post_id TEXT PRIMARY KEY REFERENCES community_posts(id) ON DELETE CASCADE,
 data TEXT NOT NULL CHECK (length(data) <= 262144),
 created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS social_conversations (
 id TEXT PRIMARY KEY,
 user_a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 user_b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 UNIQUE (user_a, user_b),
 CHECK (user_a < user_b)
);
CREATE INDEX social_conversations_a ON social_conversations(user_a, updated_at DESC);
CREATE INDEX social_conversations_b ON social_conversations(user_b, updated_at DESC);

CREATE TABLE IF NOT EXISTS social_messages (
 id TEXT PRIMARY KEY,
 conversation_id TEXT NOT NULL REFERENCES social_conversations(id) ON DELETE CASCADE,
 sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
 created_at INTEGER NOT NULL,
 read_at INTEGER
);
CREATE INDEX social_messages_thread ON social_messages(conversation_id, created_at, id);

CREATE TABLE IF NOT EXISTS social_notifications (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 type TEXT NOT NULL CHECK (type IN ('follow','reaction','comment','reply','message','event','moderation')),
 target_type TEXT NOT NULL DEFAULT '',
 target_id TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL,
 read_at INTEGER
);
CREATE INDEX social_notifications_user ON social_notifications(user_id, created_at DESC, id DESC);
CREATE INDEX social_notifications_unread ON social_notifications(user_id, read_at, created_at DESC);

CREATE TABLE IF NOT EXISTS social_reports (
 id TEXT PRIMARY KEY,
 reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 target_type TEXT NOT NULL CHECK (target_type IN ('profile','message')),
 target_id TEXT NOT NULL,
 category TEXT NOT NULL CHECK (category IN ('harassment','spam','fraud','dangerous','privacy','inappropriate','other')),
 reason TEXT NOT NULL DEFAULT '' CHECK (length(reason) <= 240),
 created_at INTEGER NOT NULL,
 reviewed_at INTEGER
);
CREATE INDEX social_reports_pending ON social_reports(created_at) WHERE reviewed_at IS NULL;

CREATE TABLE IF NOT EXISTS social_prefs (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 prefs TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(prefs))
);

CREATE TABLE IF NOT EXISTS social_limits (
 bucket TEXT PRIMARY KEY,
 n INTEGER NOT NULL,
 reset_at INTEGER NOT NULL
);

-- IRON ARENA 1.0.0 (migration 0029)
-- IRON ARENA 1.0.0: full competition/challenge/marathon lifecycle on top of
-- the existing arena concepts. Legacy community_events/event_entries and
-- event_results (kind arena/eco, seconds/grams) stay untouched for the
-- dashboard and IRON SOCIAL arena snapshots; this migration adds the richer
-- arena_events model, teams with invitations/requests, audited results with
-- five-state review and disputes, marathon daily tasks, achievements and
-- DB rate limits. No IRON WILL, medical, nutrition or progress-photo data.

CREATE TABLE IF NOT EXISTS arena_events (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
 description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 1000),
 rules TEXT NOT NULL DEFAULT '' CHECK (length(rules) <= 1500),
 discipline TEXT NOT NULL CHECK (discipline IN ('strength','bodyweight','endurance','functional','running','walking','cycling','circuit','zero','team','other')),
 format TEXT NOT NULL CHECK (format IN ('competition','challenge','marathon')),
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','registration','reg_closed','active','reviewing','finished','cancelled')),
 difficulty TEXT NOT NULL DEFAULT 'all' CHECK (difficulty IN ('beginner','intermediate','advanced','all')),
 starts_on TEXT NOT NULL,
 ends_on TEXT NOT NULL,
 reg_opens_on TEXT,
 reg_closes_on TEXT,
 max_participants INTEGER CHECK (max_participants IS NULL OR max_participants BETWEEN 2 AND 100000),
 unit TEXT NOT NULL CHECK (unit IN ('reps','kg','seconds','minutes','meters','kilometers','sessions','tasks','points')),
 winner_criteria TEXT NOT NULL DEFAULT 'high' CHECK (winner_criteria IN ('high','low')),
 team_mode INTEGER NOT NULL DEFAULT 0 CHECK (team_mode IN (0,1)),
 target_value INTEGER CHECK (target_value IS NULL OR target_value > 0),
 room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
 invited_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 finished_at INTEGER
);
CREATE INDEX arena_events_list ON arena_events(format, status, starts_on, id);
CREATE INDEX arena_events_owner ON arena_events(owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS arena_teams (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
 emblem TEXT NOT NULL DEFAULT '' CHECK (length(emblem) <= 8),
 description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 500),
 captain_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS arena_team_members (
 team_id TEXT NOT NULL REFERENCES arena_teams(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK (role IN ('captain','member')),
 joined_at INTEGER NOT NULL,
 PRIMARY KEY (team_id, user_id)
);
CREATE INDEX arena_team_members_user ON arena_team_members(user_id, team_id);

CREATE TABLE IF NOT EXISTS arena_team_requests (
 id TEXT PRIMARY KEY,
 team_id TEXT NOT NULL REFERENCES arena_teams(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 type TEXT NOT NULL CHECK (type IN ('invite','request')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
 created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 decided_at INTEGER,
 UNIQUE (team_id, user_id, type)
);

CREATE TABLE IF NOT EXISTS arena_entries (
 event_id TEXT NOT NULL REFERENCES arena_events(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 team_id TEXT REFERENCES arena_teams(id) ON DELETE SET NULL,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (event_id, user_id)
);
CREATE INDEX arena_entries_user ON arena_entries(user_id, created_at DESC);
CREATE INDEX arena_entries_team ON arena_entries(team_id, event_id);

CREATE TABLE IF NOT EXISTS arena_results (
 event_id TEXT NOT NULL REFERENCES arena_events(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 value INTEGER NOT NULL CHECK (value > 0),
 source TEXT NOT NULL CHECK (source IN ('manual','workout','zero','athlete')),
 source_ref TEXT NOT NULL DEFAULT '' CHECK (length(source_ref) <= 80),
 state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','verified','rejected','disputed')),
 reject_reason TEXT NOT NULL DEFAULT '' CHECK (length(reject_reason) <= 240),
 submitted_at INTEGER NOT NULL,
 reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
 reviewed_at INTEGER,
 PRIMARY KEY (event_id, user_id)
);
CREATE INDEX arena_results_ranking ON arena_results(event_id, state, value DESC);

CREATE TABLE IF NOT EXISTS arena_result_history (
 id TEXT PRIMARY KEY,
 event_id TEXT NOT NULL REFERENCES arena_events(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 action TEXT NOT NULL CHECK (action IN ('submitted','updated','verified','rejected','disputed','final_verified','final_rejected')),
 note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 240),
 created_at INTEGER NOT NULL
);
CREATE INDEX arena_result_history_thread ON arena_result_history(event_id, user_id, created_at, id);

CREATE TABLE IF NOT EXISTS arena_marathon_tasks (
 id TEXT PRIMARY KEY,
 event_id TEXT NOT NULL REFERENCES arena_events(id) ON DELETE CASCADE,
 day_offset INTEGER NOT NULL CHECK (day_offset BETWEEN 0 AND 366),
 title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
 description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 500),
 UNIQUE (event_id, day_offset)
);

CREATE TABLE IF NOT EXISTS arena_task_done (
 event_id TEXT NOT NULL REFERENCES arena_events(id) ON DELETE CASCADE,
 task_id TEXT NOT NULL REFERENCES arena_marathon_tasks(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 done_at INTEGER NOT NULL,
 PRIMARY KEY (task_id, user_id)
);

CREATE TABLE IF NOT EXISTS arena_achievements (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('first_entry','first_finish','first_win','podium','marathon_done','challenge_done','team_achievement','personal_record')),
 event_id TEXT REFERENCES arena_events(id) ON DELETE CASCADE,
 detail TEXT NOT NULL DEFAULT '' CHECK (length(detail) <= 240),
 created_at INTEGER NOT NULL,
 UNIQUE (user_id, kind, event_id)
);
CREATE INDEX arena_achievements_user ON arena_achievements(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS arena_prefs (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 show_in_rankings INTEGER NOT NULL DEFAULT 1 CHECK (show_in_rankings IN (0,1)),
 notify_results INTEGER NOT NULL DEFAULT 1 CHECK (notify_results IN (0,1))
);

CREATE TABLE IF NOT EXISTS arena_limits (
 bucket TEXT PRIMARY KEY,
 n INTEGER NOT NULL,
 reset_at INTEGER NOT NULL
);

-- IRON ECO 1.0.0 (migration 0030)
-- IRON ECO 1.0.0: rich eco activity log on top of the legacy eco_activities
-- journal (walk/cycle/plogging/volunteer minutes, Sync V2 triggers and the
-- IRON SOCIAL eco snapshot stay untouched; new records mirror mapped legacy
-- rows). Adds the 15-category activity log with photos and confirmation
-- states, task progress for the built-in catalog, eco challenges and events
-- (teams reused from arena_teams / IRON ARENA, notifications via
-- social_notifications like ARENA), achievements from facts, prefs and DB
-- rate limits. No exact home addresses or mandatory geolocation: event
-- place is free text. No invented CO2/saved-trees estimates anywhere.

CREATE TABLE IF NOT EXISTS eco_records (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 client_id TEXT NOT NULL DEFAULT '' CHECK (length(client_id) <= 80),
 legacy_id TEXT REFERENCES eco_activities(id) ON DELETE SET NULL,
 category TEXT NOT NULL CHECK (category IN ('cleanup_area','litter','sorting','recycling','trees','care','eco_walk','plogging','cycling','walking_routes','reuse','plastic_less','resources','public_initiative','custom')),
 title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
 description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 500),
 activity_day TEXT NOT NULL,
 minutes INTEGER NOT NULL CHECK (minutes BETWEEN 1 AND 600),
 quantity INTEGER CHECK (quantity IS NULL OR quantity > 0),
 unit TEXT NOT NULL DEFAULT 'sessions' CHECK (unit IN ('minutes','kg','items','trees','meters','sessions')),
 photo_data TEXT CHECK (photo_data IS NULL OR length(photo_data) <= 262144),
 confirm_state TEXT NOT NULL DEFAULT 'declared' CHECK (confirm_state IN ('declared','documented','verified','rejected')),
 reject_reason TEXT NOT NULL DEFAULT '' CHECK (length(reject_reason) <= 240),
 event_id TEXT REFERENCES eco_events(id) ON DELETE SET NULL,
 challenge_id TEXT REFERENCES eco_challenges(id) ON DELETE SET NULL,
 task_id TEXT NOT NULL DEFAULT '' CHECK (length(task_id) <= 40),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX eco_records_client ON eco_records(user_id, client_id) WHERE client_id <> '';
CREATE INDEX eco_records_user ON eco_records(user_id, activity_day DESC, id);
CREATE INDEX eco_records_event ON eco_records(event_id, confirm_state);
CREATE INDEX eco_records_challenge ON eco_records(challenge_id, confirm_state);

CREATE TABLE IF NOT EXISTS eco_record_history (
 id TEXT PRIMARY KEY,
 record_id TEXT NOT NULL REFERENCES eco_records(id) ON DELETE CASCADE,
 actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 action TEXT NOT NULL CHECK (action IN ('created','updated','documented','verified','rejected','deleted')),
 note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 240),
 created_at INTEGER NOT NULL
);
CREATE INDEX eco_record_history_record ON eco_record_history(record_id, created_at, id);

CREATE TABLE IF NOT EXISTS eco_task_progress (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 task_id TEXT NOT NULL CHECK (length(task_id) BETWEEN 2 AND 40),
 record_id TEXT REFERENCES eco_records(id) ON DELETE SET NULL,
 state TEXT NOT NULL DEFAULT 'started' CHECK (state IN ('started','done')),
 started_at INTEGER NOT NULL,
 done_at INTEGER,
 PRIMARY KEY (user_id, task_id)
);
CREATE INDEX eco_task_progress_done ON eco_task_progress(user_id, done_at DESC);

CREATE TABLE IF NOT EXISTS eco_challenges (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
 description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 1000),
 rules TEXT NOT NULL DEFAULT '' CHECK (length(rules) <= 1500),
 category TEXT NOT NULL DEFAULT 'custom' CHECK (category IN ('cleanup_area','litter','sorting','recycling','trees','care','eco_walk','plogging','cycling','walking_routes','reuse','plastic_less','resources','public_initiative','custom')),
 unit TEXT NOT NULL CHECK (unit IN ('minutes','kg','items','trees','meters','sessions')),
 target_value INTEGER NOT NULL CHECK (target_value > 0),
 starts_on TEXT NOT NULL,
 ends_on TEXT NOT NULL,
 team_id TEXT REFERENCES arena_teams(id) ON DELETE SET NULL,
 room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
 status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','active','finished','cancelled')),
 report TEXT NOT NULL DEFAULT '' CHECK (length(report) <= 1500),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 finished_at INTEGER
);
CREATE INDEX eco_challenges_list ON eco_challenges(status, starts_on, id);
CREATE INDEX eco_challenges_owner ON eco_challenges(owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS eco_challenge_entries (
 challenge_id TEXT NOT NULL REFERENCES eco_challenges(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (challenge_id, user_id)
);
CREATE INDEX eco_challenge_entries_user ON eco_challenge_entries(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS eco_challenge_results (
 challenge_id TEXT NOT NULL REFERENCES eco_challenges(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 value INTEGER NOT NULL CHECK (value > 0),
 state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','verified','rejected')),
 reject_reason TEXT NOT NULL DEFAULT '' CHECK (length(reject_reason) <= 240),
 submitted_at INTEGER NOT NULL,
 reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
 reviewed_at INTEGER,
 PRIMARY KEY (challenge_id, user_id)
);
CREATE INDEX eco_challenge_results_queue ON eco_challenge_results(challenge_id, state, submitted_at);

CREATE TABLE IF NOT EXISTS eco_events (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
 description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 1000),
 rules TEXT NOT NULL DEFAULT '' CHECK (length(rules) <= 1500),
 kind TEXT NOT NULL CHECK (kind IN ('cleanup','planting','eco_sport','team_action','marathon','volunteer')),
 place_text TEXT NOT NULL DEFAULT '' CHECK (length(place_text) <= 120),
 remote_format INTEGER NOT NULL DEFAULT 0 CHECK (remote_format IN (0,1)),
 event_day TEXT NOT NULL,
 max_participants INTEGER CHECK (max_participants IS NULL OR max_participants BETWEEN 2 AND 100000),
 team_id TEXT REFERENCES arena_teams(id) ON DELETE SET NULL,
 room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','registration','active','finished','cancelled')),
 report TEXT NOT NULL DEFAULT '' CHECK (length(report) <= 1500),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 finished_at INTEGER
);
CREATE INDEX eco_events_list ON eco_events(status, event_day, id);
CREATE INDEX eco_events_owner ON eco_events(owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS eco_event_entries (
 event_id TEXT NOT NULL REFERENCES eco_events(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (event_id, user_id)
);
CREATE INDEX eco_event_entries_user ON eco_event_entries(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS eco_achievements (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('first_step','defender','eco_athlete','green_week','green_month','clean_area','second_life','team_power','volunteer','ambassador')),
 ref_id TEXT NOT NULL DEFAULT '' CHECK (length(ref_id) <= 40),
 detail TEXT NOT NULL DEFAULT '' CHECK (length(detail) <= 240),
 created_at INTEGER NOT NULL,
 UNIQUE (user_id, kind, ref_id)
);
CREATE INDEX eco_achievements_user ON eco_achievements(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS eco_prefs (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 show_in_stats INTEGER NOT NULL DEFAULT 1 CHECK (show_in_stats IN (0,1)),
 notify_results INTEGER NOT NULL DEFAULT 1 CHECK (notify_results IN (0,1))
);

CREATE TABLE IF NOT EXISTS eco_limits (
 bucket TEXT PRIMARY KEY,
 n INTEGER NOT NULL,
 reset_at INTEGER NOT NULL
);

-- COACH CENTER 1.0.0 (0031)
-- COACH CENTER 1.0.0: professional coach cabinet sidecar tables.
-- Existing IRON ROOM (rooms/room_members/room_sessions/room_attendance/
-- room_coach_consents), legacy training_plans/plan_assignments, coach_profiles
-- and ai_profiles stay untouched and are reused by server/coach.mjs.
-- Consent categories are granular (profile|training|body|recovery|attendance);
-- revocation is enforced server-side on every read. Athlete progress photos
-- (athlete_measurements.photo_data) are never selected by the coach API.

CREATE TABLE coach_center_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 photo_data TEXT CHECK (photo_data IS NULL OR length(photo_data) <= 262144),
 directions TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(directions)),
 experience_years INTEGER NOT NULL DEFAULT 0 CHECK (experience_years BETWEEN 0 AND 80),
 education TEXT NOT NULL DEFAULT '' CHECK (length(education) <= 200),
 qualification TEXT NOT NULL DEFAULT '' CHECK (length(qualification) <= 200),
 certificates TEXT NOT NULL DEFAULT '' CHECK (length(certificates) <= 500),
 formats TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(formats)),
 accepting_clients INTEGER NOT NULL DEFAULT 1 CHECK (accepting_clients IN (0,1)),
 contact_email TEXT NOT NULL DEFAULT '' CHECK (length(contact_email) <= 120),
 contact_phone TEXT NOT NULL DEFAULT '' CHECK (length(contact_phone) <= 40),
 notify_results INTEGER NOT NULL DEFAULT 1 CHECK (notify_results IN (0,1)),
 updated_at INTEGER NOT NULL
);

CREATE TABLE coach_clients (
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 athlete_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 status TEXT NOT NULL CHECK (status IN ('invited','requested','active','paused','archived','ended')),
 source_room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
 notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= 1000),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 PRIMARY KEY (coach_id, athlete_id)
);
CREATE INDEX coach_clients_coach ON coach_clients(coach_id,status,athlete_id);
CREATE INDEX coach_clients_athlete ON coach_clients(athlete_id,status,coach_id);

CREATE TABLE coach_client_consents (
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 athlete_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 categories TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(categories)),
 granted_at INTEGER NOT NULL,
 revoked_at INTEGER,
 PRIMARY KEY (coach_id, athlete_id)
);
CREATE INDEX coach_consents_athlete ON coach_client_consents(athlete_id,revoked_at);

CREATE TABLE coach_room_meta (
 room_id TEXT PRIMARY KEY REFERENCES rooms(id) ON DELETE CASCADE,
 archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0,1)),
 direction TEXT NOT NULL DEFAULT '' CHECK (length(direction) <= 80),
 level TEXT NOT NULL DEFAULT '' CHECK (length(level) <= 40),
 updated_at INTEGER NOT NULL
);

CREATE TABLE coach_programs (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
 kind TEXT NOT NULL CHECK (kind IN ('single','weekly','days30','days60','days90','custom','recovery','bodyweight','zero_equipment')),
 duration_days INTEGER NOT NULL CHECK (duration_days BETWEEN 1 AND 3650),
 goal TEXT NOT NULL DEFAULT '' CHECK (length(goal) <= 200),
 items TEXT NOT NULL CHECK (json_valid(items)),
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','paused','finished','archived')),
 version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
 is_template INTEGER NOT NULL DEFAULT 0 CHECK (is_template IN (0,1)),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE INDEX coach_programs_owner ON coach_programs(owner_id,status,created_at DESC);

CREATE TABLE coach_program_versions (
 id TEXT PRIMARY KEY,
 program_id TEXT NOT NULL REFERENCES coach_programs(id) ON DELETE CASCADE,
 version INTEGER NOT NULL CHECK (version >= 1),
 snapshot TEXT NOT NULL CHECK (json_valid(snapshot)),
 created_at INTEGER NOT NULL,
 UNIQUE (program_id, version)
);

CREATE TABLE coach_assignments (
 id TEXT PRIMARY KEY,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 athlete_id TEXT REFERENCES users(id) ON DELETE CASCADE,
 room_id TEXT REFERENCES rooms(id) ON DELETE CASCADE,
 program_id TEXT REFERENCES coach_programs(id) ON DELETE SET NULL,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
 items TEXT NOT NULL CHECK (json_valid(items)),
 instructions TEXT NOT NULL DEFAULT '' CHECK (length(instructions) <= 1000),
 scheduled_on TEXT NOT NULL,
 scheduled_at INTEGER,
 calendar_event_id TEXT,
 status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','received','started','done','partial','missed','rescheduled','cancelled')),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 CHECK ((athlete_id IS NOT NULL AND room_id IS NULL) OR (athlete_id IS NULL AND room_id IS NOT NULL))
);
CREATE INDEX coach_assignments_coach ON coach_assignments(coach_id,status,scheduled_on);
CREATE INDEX coach_assignments_athlete ON coach_assignments(athlete_id,status,scheduled_on);
CREATE INDEX coach_assignments_room ON coach_assignments(room_id,status,scheduled_on);

CREATE TABLE coach_assignment_results (
 assignment_id TEXT NOT NULL REFERENCES coach_assignments(id) ON DELETE CASCADE,
 athlete_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 status TEXT NOT NULL CHECK (status IN ('received','started','done','partial','missed','rescheduled','cancelled')),
 workout_id TEXT REFERENCES workouts(id) ON DELETE SET NULL,
 actual_minutes INTEGER CHECK (actual_minutes IS NULL OR actual_minutes BETWEEN 1 AND 600),
 rpe INTEGER CHECK (rpe IS NULL OR rpe BETWEEN 1 AND 10),
 difficulty INTEGER CHECK (difficulty IS NULL OR difficulty BETWEEN 1 AND 10),
 note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 500),
 coach_feedback TEXT NOT NULL DEFAULT '' CHECK (length(coach_feedback) <= 1000),
 updated_at INTEGER NOT NULL,
 PRIMARY KEY (assignment_id, athlete_id)
);
CREATE INDEX coach_results_athlete ON coach_assignment_results(athlete_id,status,updated_at DESC);

CREATE TABLE coach_calendar_events (
 id TEXT PRIMARY KEY,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 athlete_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
 kind TEXT NOT NULL CHECK (kind IN ('session','group','online','consultation','client_training','marathon','sport_event','eco_event','personal')),
 starts_at INTEGER NOT NULL,
 ends_at INTEGER NOT NULL,
 timezone TEXT NOT NULL DEFAULT 'UTC' CHECK (length(timezone) <= 40),
 recurrence TEXT NOT NULL DEFAULT 'none' CHECK (recurrence IN ('none','weekly')),
 notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= 500),
 cancelled_at INTEGER,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 CHECK (ends_at > starts_at)
);
CREATE INDEX coach_calendar_coach ON coach_calendar_events(coach_id,starts_at,id);
CREATE INDEX coach_calendar_athlete ON coach_calendar_events(athlete_id,starts_at);

CREATE TABLE coach_attendance (
 id TEXT PRIMARY KEY,
 calendar_event_id TEXT REFERENCES coach_calendar_events(id) ON DELETE CASCADE,
 room_session_id TEXT REFERENCES room_sessions(id) ON DELETE CASCADE,
 athlete_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 status TEXT NOT NULL CHECK (status IN ('present','absent','late','rescheduled','cancelled','self_done')),
 note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 300),
 recorded_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 UNIQUE (calendar_event_id, athlete_id),
 UNIQUE (room_session_id, athlete_id)
);
CREATE INDEX coach_attendance_athlete ON coach_attendance(athlete_id,recorded_at DESC);
CREATE INDEX coach_attendance_coach ON coach_attendance(coach_id,recorded_at DESC);

CREATE TABLE coach_attendance_history (
 id TEXT PRIMARY KEY,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 athlete_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 calendar_event_id TEXT,
 room_session_id TEXT,
 action TEXT NOT NULL CHECK (action IN ('created','updated')),
 old_status TEXT NOT NULL DEFAULT '',
 new_status TEXT NOT NULL,
 actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL
);
CREATE INDEX coach_attendance_history_athlete ON coach_attendance_history(athlete_id,created_at DESC);

CREATE TABLE coach_reports (
 id TEXT PRIMARY KEY,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 athlete_id TEXT REFERENCES users(id) ON DELETE CASCADE,
 room_id TEXT REFERENCES rooms(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('workout','weekly','monthly','program','athlete','group','marathon','attendance')),
 assignment_id TEXT REFERENCES coach_assignments(id) ON DELETE SET NULL,
 marathon_event_id TEXT REFERENCES arena_events(id) ON DELETE SET NULL,
 period_start TEXT NOT NULL,
 period_end TEXT NOT NULL,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 120),
 content TEXT NOT NULL CHECK (json_valid(content)),
 coach_comment TEXT NOT NULL DEFAULT '' CHECK (length(coach_comment) <= 1000),
 sent_at INTEGER,
 created_at INTEGER NOT NULL
);
CREATE INDEX coach_reports_coach ON coach_reports(coach_id,created_at DESC);
CREATE INDEX coach_reports_athlete ON coach_reports(athlete_id,created_at DESC);

CREATE TABLE coach_ai_drafts (
 id TEXT PRIMARY KEY,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 athlete_id TEXT REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('program','summary','alternatives','plan')),
 payload TEXT NOT NULL CHECK (json_valid(payload)),
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','applied','discarded')),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE INDEX coach_ai_drafts_coach ON coach_ai_drafts(coach_id,status,created_at DESC);

CREATE TABLE coach_limits (
 bucket TEXT PRIMARY KEY,
 n INTEGER NOT NULL,
 reset_at INTEGER NOT NULL
);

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
-- IRON JUNIOR FINAL 1.0.0 + єдине джерело дати народження.
-- Повна дата народження облікового запису зберігається лише в захищеній
-- таблиці account_birth_dates; публічні/соціальні запити її не читають.
-- ai_profiles.birth_year лишається лише сумісним полем AI-налаштувань і
-- більше не визначає вікову категорію, коли дату задано в account_birth_dates.

CREATE TABLE account_birth_dates (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 birth_date TEXT NOT NULL CHECK (length(birth_date) = 10),
 source TEXT NOT NULL CHECK (source IN ('registration','backfill','correction')),
 updated_at INTEGER NOT NULL
);

CREATE TABLE account_age_changes (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('set','correction')),
 old_year INTEGER,
 new_year INTEGER NOT NULL,
 at INTEGER NOT NULL
);

CREATE INDEX account_age_changes_user ON account_age_changes(user_id, at);

CREATE TABLE junior_invitations (
 id TEXT PRIMARY KEY,
 room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 guardian_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL,
 consent_at INTEGER,
 jurisdiction TEXT,
 consent_version TEXT,
 verified_at INTEGER,
 verified_by TEXT,
 revoked_at INTEGER,
 CHECK (coach_id <> guardian_id),
 CHECK ((verified_at IS NULL) = (verified_by IS NULL)),
 CHECK (verified_at IS NULL OR consent_at IS NOT NULL)
);

CREATE INDEX junior_guardian_invitations ON junior_invitations(guardian_id, expires_at);
CREATE INDEX junior_coach_invitations ON junior_invitations(coach_id, expires_at);

CREATE TABLE junior_profiles (
 id TEXT PRIMARY KEY REFERENCES junior_invitations(id) ON DELETE CASCADE,
 nickname TEXT NOT NULL CHECK (length(nickname) BETWEEN 1 AND 40),
 age_band TEXT NOT NULL CHECK (age_band IN ('under6','6-8','9-11')),
 review_at INTEGER NOT NULL
);

CREATE TABLE junior_activity (
 id TEXT PRIMARY KEY,
 profile_id TEXT NOT NULL REFERENCES junior_profiles(id) ON DELETE CASCADE,
 activity TEXT NOT NULL CHECK (activity IN ('active-play','coordination','movement-skills','bodyweight-basics')),
 activity_day TEXT NOT NULL,
 UNIQUE (profile_id, activity_day, activity)
);

ALTER TABLE junior_invitations ADD COLUMN permissions TEXT;
ALTER TABLE junior_invitations ADD COLUMN link_token_hash TEXT;

CREATE TABLE junior_groups (
 id TEXT PRIMARY KEY,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
 age_band TEXT NOT NULL CHECK (age_band IN ('under6','6-8','9-11','12-14','15-17')),
 room_id TEXT REFERENCES rooms(id) ON DELETE SET NULL,
 created_at INTEGER NOT NULL
);

CREATE INDEX junior_groups_coach ON junior_groups(coach_id, created_at);

CREATE TABLE junior_group_members (
 group_id TEXT NOT NULL REFERENCES junior_groups(id) ON DELETE CASCADE,
 member_kind TEXT NOT NULL CHECK (member_kind IN ('profile','user')),
 member_id TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (group_id, member_kind, member_id)
);

CREATE TABLE junior_consent_events (
 id TEXT PRIMARY KEY,
 invitation_id TEXT NOT NULL REFERENCES junior_invitations(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('invited','submitted','granted','verified','revoked','regranted','link_created','link_used')),
 actor_id TEXT,
 permissions TEXT,
 consent_version TEXT,
 at INTEGER NOT NULL
);

CREATE INDEX junior_consent_events_invitation ON junior_consent_events(invitation_id, at);

CREATE TABLE junior_programs (
 id TEXT PRIMARY KEY,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 profile_id TEXT REFERENCES junior_profiles(id) ON DELETE CASCADE,
 group_id TEXT REFERENCES junior_groups(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
 exercise_ids TEXT NOT NULL CHECK (json_valid(exercise_ids)),
 age_band TEXT NOT NULL,
 sessions_done INTEGER NOT NULL DEFAULT 0 CHECK (sessions_done >= 0),
 created_at INTEGER NOT NULL,
 CHECK (profile_id IS NOT NULL OR group_id IS NOT NULL)
);

CREATE INDEX junior_programs_coach ON junior_programs(coach_id, created_at);
CREATE INDEX junior_programs_profile ON junior_programs(profile_id, created_at);

CREATE TABLE junior_achievements (
 id TEXT PRIMARY KEY,
 profile_id TEXT NOT NULL REFERENCES junior_profiles(id) ON DELETE CASCADE,
 badge TEXT NOT NULL CHECK (badge IN ('first-step','active-week','balance-master','team-player','new-move','persistence','friend-of-sport','nature-guardian')),
 awarded_at INTEGER NOT NULL,
 UNIQUE (profile_id, badge)
);

CREATE INDEX junior_achievements_profile ON junior_achievements(profile_id, awarded_at);

CREATE TABLE junior_observations (
 id TEXT PRIMARY KEY,
 profile_id TEXT NOT NULL REFERENCES junior_profiles(id) ON DELETE CASCADE,
 coach_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('participation','balance','coordination','mobility','controlled-movement','endurance','teamwork')),
 note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 500),
 created_at INTEGER NOT NULL
);

CREATE INDEX junior_observations_profile ON junior_observations(profile_id, created_at);
-- ADMIN CENTER FINAL 1.0.0: ролі адміністраторів, журнал аудиту, єдина черга
-- модерації, попередження/обмеження, прапори модулів, системні та AI-налаштування,
-- реєстр резервних копій. Власник (IRON_ADMIN_USER_ID + TOTP) лишається коренем;
-- делеговані ролі видає лише власник, самопідвищення заборонено сервером.

CREATE TABLE admin_cabinet_sessions (
 session_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL
);

CREATE INDEX admin_cabinet_sessions_expires ON admin_cabinet_sessions(expires_at);

CREATE TABLE admin_grants (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK (role IN ('admin','moderator','support','junior_operator','observer')),
 granted_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 granted_at INTEGER NOT NULL,
 revoked_at INTEGER,
 permissions TEXT NOT NULL DEFAULT '[]',
 suspended_at INTEGER
);

CREATE TABLE admin_totp_secrets (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 secret_enc TEXT NOT NULL, confirmed_at INTEGER, created_at INTEGER NOT NULL
);

CREATE INDEX admin_grants_role ON admin_grants(role, revoked_at);

ALTER TABLE admin_audit ADD COLUMN detail TEXT;
ALTER TABLE admin_audit ADD COLUMN reason TEXT;

CREATE TABLE admin_moderation_cases (
 id TEXT PRIMARY KEY,
 source TEXT NOT NULL CHECK (source IN ('post','comment','profile','message','room','arena','eco','privacy','junior')),
 source_id TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','needs_info','upheld','rejected','closed','appealed')),
 assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 detail TEXT NOT NULL DEFAULT '' CHECK (length(detail) <= 500),
 reason TEXT NOT NULL DEFAULT '' CHECK (length(reason) <= 1000),
 decision TEXT NOT NULL DEFAULT '' CHECK (length(decision) <= 200),
 created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 decided_by TEXT REFERENCES users(id) ON DELETE SET NULL,
 decided_at INTEGER
);

CREATE INDEX admin_cases_status ON admin_moderation_cases(status, created_at);
CREATE INDEX admin_cases_source ON admin_moderation_cases(source, source_id);

CREATE TABLE admin_warnings (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 issued_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 reason TEXT NOT NULL CHECK (length(reason) BETWEEN 1 AND 500),
 created_at INTEGER NOT NULL,
 expires_at INTEGER
);

CREATE INDEX admin_warnings_user ON admin_warnings(user_id, created_at);

CREATE TABLE admin_restrictions (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 reason TEXT NOT NULL CHECK (length(reason) BETWEEN 1 AND 500),
 starts_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 CHECK (expires_at > starts_at)
);

CREATE TABLE admin_module_flags (
 module TEXT PRIMARY KEY CHECK (module IN ('athlete','ai','zero','will','social','arena','eco','coach','room','junior')),
 maintenance INTEGER NOT NULL DEFAULT 0 CHECK (maintenance IN (0,1)),
 note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 500),
 updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
 updated_at INTEGER
);

INSERT INTO admin_module_flags(module) VALUES ('athlete'),('ai'),('zero'),('will'),('social'),('arena'),('eco'),('coach'),('room'),('junior');

CREATE TABLE admin_settings (
 key TEXT PRIMARY KEY,
 value TEXT NOT NULL CHECK (length(value) <= 2000),
 updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
 updated_at INTEGER
);

CREATE TABLE admin_ai_config (
 key TEXT PRIMARY KEY CHECK (key IN ('cloud_enabled','daily_limit','fallback_enabled')),
 value TEXT NOT NULL CHECK (length(value) <= 100),
 updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
 updated_at INTEGER
);

CREATE TABLE admin_backups (
 id TEXT PRIMARY KEY,
 label TEXT NOT NULL CHECK (length(label) BETWEEN 1 AND 120),
 size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
 sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
 status TEXT NOT NULL CHECK (status IN ('recorded','verified','failed')),
 note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 500),
 recorded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL
);

CREATE INDEX admin_backups_created ON admin_backups(created_at DESC);

CREATE TABLE account_deletions (
 user_id_hash TEXT PRIMARY KEY,
 deleted_at INTEGER NOT NULL
);
