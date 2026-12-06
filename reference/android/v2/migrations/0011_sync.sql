-- Store only the latest image of each record, including deletions. AUTOINCREMENT
-- assigns a new cursor on every replacement, even when the same entity changes.
CREATE TABLE sync_records (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 entity TEXT NOT NULL, record_id TEXT NOT NULL, data TEXT CHECK(data IS NULL OR json_valid(data)),
 UNIQUE(user_id,entity,record_id)
);
CREATE INDEX sync_records_pull ON sync_records(user_id,seq);
CREATE TABLE sync_receipts (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 op_id TEXT NOT NULL, fingerprint TEXT NOT NULL, state TEXT NOT NULL
 CHECK(state IN ('pending','applied','conflict')), revision INTEGER,
 PRIMARY KEY(user_id,op_id)
);


CREATE TRIGGER sync_workouts_insert AFTER INSERT ON workouts BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'workout',NEW.id,json_object('title',NEW.title,'minutes',NEW.minutes,'date',NEW.completed_on,'createdAt',NEW.created_at,'sourceId',NEW.source_id);
END;

CREATE TRIGGER sync_workouts_update AFTER UPDATE ON workouts BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'workout',NEW.id,json_object('title',NEW.title,'minutes',NEW.minutes,'date',NEW.completed_on,'createdAt',NEW.created_at,'sourceId',NEW.source_id);
END;

CREATE TRIGGER sync_workouts_delete AFTER DELETE ON workouts BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'workout',OLD.id,NULL;
END;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT t.user_id,'workout',t.id,json_object('title',t.title,'minutes',t.minutes,'date',t.completed_on,'createdAt',t.created_at,'sourceId',t.source_id) FROM workouts t;

CREATE TRIGGER sync_training_plans_insert AFTER INSERT ON training_plans BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'plan',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at);
END;

CREATE TRIGGER sync_training_plans_update AFTER UPDATE ON training_plans BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'plan',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at);
END;

CREATE TRIGGER sync_training_plans_delete AFTER DELETE ON training_plans BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.owner_id,'plan',OLD.id,NULL;
END;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT t.owner_id,'plan',t.id,json_object('title',t.title,'items',json(t.items),'createdAt',t.created_at) FROM training_plans t;

CREATE TRIGGER sync_habits_insert AFTER INSERT ON habits BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'habit',NEW.id,json_object('title',NEW.title,'createdAt',NEW.created_at);
END;

CREATE TRIGGER sync_habits_update AFTER UPDATE ON habits BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'habit',NEW.id,json_object('title',NEW.title,'createdAt',NEW.created_at);
END;

CREATE TRIGGER sync_habits_delete AFTER DELETE ON habits BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'habit',OLD.id,NULL;
END;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT t.user_id,'habit',t.id,json_object('title',t.title,'createdAt',t.created_at) FROM habits t;

CREATE TRIGGER sync_athlete_profiles_insert AFTER INSERT ON athlete_profiles BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'athleteProfile',NEW.user_id,json_object('goal',NEW.goal,'level',NEW.level,'equipment',NEW.equipment);
END;

CREATE TRIGGER sync_athlete_profiles_update AFTER UPDATE ON athlete_profiles BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'athleteProfile',NEW.user_id,json_object('goal',NEW.goal,'level',NEW.level,'equipment',NEW.equipment);
END;

CREATE TRIGGER sync_athlete_profiles_delete AFTER DELETE ON athlete_profiles BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'athleteProfile',OLD.user_id,NULL;
END;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT t.user_id,'athleteProfile',t.user_id,json_object('goal',t.goal,'level',t.level,'equipment',t.equipment) FROM athlete_profiles t;

CREATE TRIGGER sync_coach_profiles_insert AFTER INSERT ON coach_profiles BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'coachProfile',NEW.user_id,json_object('specialty',NEW.specialty,'bio',NEW.bio);
END;

CREATE TRIGGER sync_coach_profiles_update AFTER UPDATE ON coach_profiles BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'coachProfile',NEW.user_id,json_object('specialty',NEW.specialty,'bio',NEW.bio);
END;

CREATE TRIGGER sync_coach_profiles_delete AFTER DELETE ON coach_profiles BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'coachProfile',OLD.user_id,NULL;
END;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT t.user_id,'coachProfile',t.user_id,json_object('specialty',t.specialty,'bio',t.bio) FROM coach_profiles t;

CREATE TRIGGER sync_eco_activities_insert AFTER INSERT ON eco_activities BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'ecoActivity',NEW.id,json_object('activity',NEW.activity,'date',NEW.activity_day,'minutes',NEW.minutes);
END;

CREATE TRIGGER sync_eco_activities_update AFTER UPDATE ON eco_activities BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'ecoActivity',NEW.id,json_object('activity',NEW.activity,'date',NEW.activity_day,'minutes',NEW.minutes);
END;

CREATE TRIGGER sync_eco_activities_delete AFTER DELETE ON eco_activities BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'ecoActivity',OLD.id,NULL;
END;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT t.user_id,'ecoActivity',t.id,json_object('activity',t.activity,'date',t.activity_day,'minutes',t.minutes) FROM eco_activities t;

CREATE TRIGGER sync_plan_assignments_insert AFTER INSERT ON plan_assignments BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.athlete_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id);
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.coach_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id);
END;

CREATE TRIGGER sync_plan_assignments_update AFTER UPDATE ON plan_assignments BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.athlete_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id);
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.coach_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id);
END;

CREATE TRIGGER sync_plan_assignments_delete AFTER DELETE ON plan_assignments BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.athlete_id,'assignment',OLD.id,NULL;
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.coach_id,'assignment',OLD.id,NULL;
END;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT t.athlete_id,'assignment',t.id,json_object('title',t.title,'items',json(t.items),'createdAt',t.created_at,'roomId',t.room_id,'coachId',t.coach_id,'athleteId',t.athlete_id) FROM plan_assignments t;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT t.coach_id,'assignment',t.id,json_object('title',t.title,'items',json(t.items),'createdAt',t.created_at,'roomId',t.room_id,'coachId',t.coach_id,'athleteId',t.athlete_id) FROM plan_assignments t;

CREATE TRIGGER sync_habits_child_cleanup BEFORE DELETE ON habits BEGIN
  DELETE FROM habit_days WHERE habit_id=OLD.id;
END;

CREATE TRIGGER sync_habit_days_insert AFTER INSERT ON habit_days BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT h.user_id,'habitDay',NEW.habit_id||':'||NEW.day,json_object('habitId',NEW.habit_id,'date',NEW.day) FROM habits h WHERE h.id=NEW.habit_id;
END;

CREATE TRIGGER sync_habit_days_delete AFTER DELETE ON habit_days BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT h.user_id,'habitDay',OLD.habit_id||':'||OLD.day,NULL FROM habits h WHERE h.id=OLD.habit_id;
END;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT h.user_id,'habitDay',d.habit_id||':'||d.day,json_object('habitId',d.habit_id,'date',d.day) FROM habit_days d JOIN habits h ON h.id=d.habit_id;

CREATE TRIGGER sync_rooms_insert AFTER INSERT ON rooms BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'room',NEW.id,json_object('title',NEW.title,'description',NEW.description,'accent',NEW.accent,'ownerId',NEW.owner_id);
END;

CREATE TRIGGER sync_rooms_update AFTER UPDATE ON rooms BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'room',NEW.id,json_object('title',NEW.title,'description',NEW.description,'accent',NEW.accent,'ownerId',NEW.owner_id);
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT m.user_id,'room',NEW.id,json_object('title',NEW.title,'description',NEW.description,'accent',NEW.accent,'ownerId',NEW.owner_id) FROM room_members m WHERE m.room_id=NEW.id;
END;

CREATE TRIGGER sync_rooms_delete AFTER DELETE ON rooms BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.owner_id,'room',OLD.id,NULL;
END;

CREATE TRIGGER sync_rooms_child_cleanup BEFORE DELETE ON rooms BEGIN
  DELETE FROM room_members WHERE room_id=OLD.id;
END;

CREATE TRIGGER sync_room_members_insert AFTER INSERT ON room_members BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'room',NEW.room_id,json_object('title',r.title,'description',r.description,'accent',r.accent,'ownerId',r.owner_id) FROM rooms r WHERE r.id=NEW.room_id AND r.owner_id<>NEW.user_id;
END;

CREATE TRIGGER sync_room_members_delete AFTER DELETE ON room_members BEGIN
  INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'room',OLD.room_id,NULL FROM rooms r WHERE r.id=OLD.room_id AND r.owner_id<>OLD.user_id;
END;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT r.owner_id,'room',r.id,json_object('title',r.title,'description',r.description,'accent',r.accent,'ownerId',r.owner_id) FROM rooms r;

INSERT OR REPLACE INTO sync_records (user_id,entity,record_id,data) SELECT m.user_id,'room',r.id,json_object('title',r.title,'description',r.description,'accent',r.accent,'ownerId',r.owner_id) FROM rooms r JOIN room_members m ON m.room_id=r.id WHERE r.owner_id<>m.user_id;
