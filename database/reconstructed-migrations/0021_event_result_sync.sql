-- Reconstructed from the deployed schema for offline verification.

CREATE TRIGGER sync_event_result_insert AFTER INSERT ON event_results BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT NEW.user_id,'eventResult',NEW.event_id,
 json_object('value',NEW.value,'unit',NEW.unit,'state',NEW.state)
 FROM community_events e WHERE e.id=NEW.event_id AND e.archived_at IS NULL
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_event_result_update AFTER UPDATE ON event_results BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT NEW.user_id,'eventResult',NEW.event_id,
 json_object('value',NEW.value,'unit',NEW.unit,'state',NEW.state)
 FROM community_events e WHERE e.id=NEW.event_id AND e.archived_at IS NULL
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_event_result_delete AFTER DELETE ON event_results BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT OLD.user_id,'eventResult',OLD.event_id,NULL FROM users WHERE id=OLD.user_id
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_event_result_archive AFTER UPDATE OF archived_at ON community_events
WHEN OLD.archived_at IS NULL AND NEW.archived_at IS NOT NULL BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT r.user_id,'eventResult',r.event_id,NULL FROM event_results r WHERE r.event_id=NEW.id
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;
