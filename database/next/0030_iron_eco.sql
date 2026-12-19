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
