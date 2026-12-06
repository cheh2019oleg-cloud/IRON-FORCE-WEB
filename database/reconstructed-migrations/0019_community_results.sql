-- Reconstructed from the deployed schema for offline verification.

CREATE TABLE event_results (
 event_id TEXT NOT NULL,
 user_id TEXT NOT NULL,
 value INTEGER NOT NULL CHECK(value BETWEEN 1 AND 100000000),
 unit TEXT NOT NULL CHECK(unit IN ('seconds','grams')),
 state TEXT NOT NULL DEFAULT 'submitted' CHECK(state IN ('submitted','verified','rejected')),
 submitted_at INTEGER NOT NULL,
 reviewed_at INTEGER,
 PRIMARY KEY(event_id,user_id),
 FOREIGN KEY(event_id,user_id) REFERENCES event_entries(event_id,user_id) ON DELETE CASCADE
);

CREATE INDEX event_results_ranking ON event_results(event_id,state,value);
