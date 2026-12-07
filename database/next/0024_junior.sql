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
