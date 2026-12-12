-- HARD DELETE tombstones: after a confirmed permanent account deletion the
-- SHA-256 hash of the deleted user id is kept here (no personal data). If an
-- operator restores a backup taken before the deletion, the worker replays
-- the hard delete for tombstoned ids on next authentication touch, so a
-- deleted account never resurrects in the active system. A new registration
-- with the same email gets a fresh id and is never matched.

CREATE TABLE account_deletions (
 user_id_hash TEXT PRIMARY KEY,
 deleted_at INTEGER NOT NULL
);
