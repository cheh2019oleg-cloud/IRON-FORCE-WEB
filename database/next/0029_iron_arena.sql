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
