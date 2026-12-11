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
