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
