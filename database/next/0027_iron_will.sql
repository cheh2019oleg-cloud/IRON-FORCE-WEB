-- IRON WILL 1.0.0: extended habits (bad/good kinds, categories, smoking
-- counters), relapses without losing history, private self-control diary,
-- personal goals with steps, will settings (reminders, AI consent).

ALTER TABLE habits ADD COLUMN kind TEXT NOT NULL DEFAULT 'good' CHECK (kind IN ('bad','good'));
ALTER TABLE habits ADD COLUMN category TEXT NOT NULL DEFAULT 'custom' CHECK (category IN ('smoking','ecig','nicotine','alcohol','energy','gambling','social','phone','sleep_bad','procrastination','training','morning','walks','sleep','water','food','reading','learning','planning','rest','development','custom'));
ALTER TABLE habits ADD COLUMN start_day TEXT;
ALTER TABLE habits ADD COLUMN goal_text TEXT NOT NULL DEFAULT '' CHECK (length(goal_text) <= 200);
ALTER TABLE habits ADD COLUMN initial_freq INTEGER CHECK (initial_freq IS NULL OR initial_freq BETWEEN 0 AND 1000);
ALTER TABLE habits ADD COLUMN mode TEXT NOT NULL DEFAULT 'build' CHECK (mode IN ('quit','reduce','build'));
ALTER TABLE habits ADD COLUMN motivation TEXT NOT NULL DEFAULT '' CHECK (length(motivation) <= 300);
ALTER TABLE habits ADD COLUMN reminder_time TEXT CHECK (reminder_time IS NULL OR length(reminder_time) = 5);
ALTER TABLE habits ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0,1));
ALTER TABLE habits ADD COLUMN cigarettes_per_day INTEGER CHECK (cigarettes_per_day IS NULL OR cigarettes_per_day BETWEEN 0 AND 200);
ALTER TABLE habits ADD COLUMN price_per_pack_cents INTEGER CHECK (price_per_pack_cents IS NULL OR price_per_pack_cents BETWEEN 0 AND 1000000);
ALTER TABLE habits ADD COLUMN cigarettes_per_pack INTEGER CHECK (cigarettes_per_pack IS NULL OR cigarettes_per_pack BETWEEN 1 AND 100);
ALTER TABLE habits ADD COLUMN last_smoked_at INTEGER;
ALTER TABLE habits ADD COLUMN daily_target INTEGER CHECK (daily_target IS NULL OR daily_target BETWEEN 1 AND 10000);
ALTER TABLE habits ADD COLUMN target_unit TEXT NOT NULL DEFAULT '' CHECK (length(target_unit) <= 20);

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
