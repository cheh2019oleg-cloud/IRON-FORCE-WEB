-- Reconstructed from the deployed schema for offline verification.

CREATE TABLE account_settings (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 email_verified_at INTEGER,
 searchable INTEGER NOT NULL DEFAULT 0 CHECK(searchable IN (0,1))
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
