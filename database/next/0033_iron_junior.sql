-- IRON JUNIOR FINAL 1.0.0 + єдине джерело дати народження.
-- Повна дата народження облікового запису зберігається лише в захищеній
-- таблиці account_birth_dates; публічні/соціальні запити її не читають.
-- ai_profiles.birth_year лишається лише сумісним полем AI-налаштувань і
-- більше не визначає вікову категорію, коли дату задано в account_birth_dates.
-- Базові таблиці JUNIOR (раніше 0024, у production не застосовувалися) — для
-- самодостатності міграції на проді:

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
