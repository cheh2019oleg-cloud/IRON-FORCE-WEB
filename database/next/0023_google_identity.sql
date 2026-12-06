CREATE TABLE google_identities (
 subject TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
 linked_at INTEGER NOT NULL
);

CREATE TABLE google_challenges (
 nonce_hash TEXT PRIMARY KEY NOT NULL,
 platform TEXT NOT NULL CHECK(platform IN ('web','mobile')),
 purpose TEXT NOT NULL CHECK(purpose IN ('login','link')),
 user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL,
 CHECK((purpose='login' AND user_id IS NULL) OR (purpose='link' AND user_id IS NOT NULL))
);

CREATE INDEX google_challenges_expiry ON google_challenges(expires_at);
