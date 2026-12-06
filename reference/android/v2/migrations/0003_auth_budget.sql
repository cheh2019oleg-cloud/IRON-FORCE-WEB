CREATE TABLE auth_budget (
 bucket TEXT PRIMARY KEY, attempts INTEGER NOT NULL,
 expires_at INTEGER NOT NULL
);
CREATE INDEX auth_budget_expires ON auth_budget(expires_at);
