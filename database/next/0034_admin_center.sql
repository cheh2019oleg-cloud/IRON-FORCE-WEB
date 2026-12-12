-- ADMIN CENTER FINAL 1.0.0: ролі адміністраторів, журнал аудиту, єдина черга
-- модерації, попередження/обмеження, прапори модулів, системні та AI-налаштування,
-- реєстр резервних копій. Власник (IRON_ADMIN_USER_ID + TOTP) лишається коренем;
-- делеговані ролі видає лише власник, самопідвищення заборонено сервером.

CREATE TABLE admin_grants (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK (role IN ('admin','moderator','support','junior_operator','observer')),
 granted_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 granted_at INTEGER NOT NULL,
 revoked_at INTEGER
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
