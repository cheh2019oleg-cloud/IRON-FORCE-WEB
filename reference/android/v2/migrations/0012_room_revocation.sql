-- Revoking a membership also revokes that room's assignment projections.
-- Completed workout logs remain private records owned by the athlete.
CREATE TRIGGER revoke_room_assignments BEFORE DELETE ON room_members BEGIN
 DELETE FROM plan_assignments WHERE room_id=OLD.room_id AND athlete_id=OLD.user_id;
END;
