-- Explicit UPSERT prevents conflict policy inheritance from the calling statement.

DROP TRIGGER sync_workouts_insert;
CREATE TRIGGER sync_workouts_insert AFTER INSERT ON workouts BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'workout',NEW.id,json_object('title',NEW.title,'minutes',NEW.minutes,'date',NEW.completed_on,'createdAt',NEW.created_at,'sourceId',NEW.source_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_workouts_update;
CREATE TRIGGER sync_workouts_update AFTER UPDATE ON workouts BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'workout',NEW.id,json_object('title',NEW.title,'minutes',NEW.minutes,'date',NEW.completed_on,'createdAt',NEW.created_at,'sourceId',NEW.source_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_workouts_delete;
CREATE TRIGGER sync_workouts_delete AFTER DELETE ON workouts BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'workout',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_training_plans_insert;
CREATE TRIGGER sync_training_plans_insert AFTER INSERT ON training_plans BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'plan',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_training_plans_update;
CREATE TRIGGER sync_training_plans_update AFTER UPDATE ON training_plans BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'plan',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_training_plans_delete;
CREATE TRIGGER sync_training_plans_delete AFTER DELETE ON training_plans BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.owner_id,'plan',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_habits_insert;
CREATE TRIGGER sync_habits_insert AFTER INSERT ON habits BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'habit',NEW.id,json_object('title',NEW.title,'createdAt',NEW.created_at) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_habits_update;
CREATE TRIGGER sync_habits_update AFTER UPDATE ON habits BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'habit',NEW.id,json_object('title',NEW.title,'createdAt',NEW.created_at) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_habits_delete;
CREATE TRIGGER sync_habits_delete AFTER DELETE ON habits BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'habit',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_athlete_profiles_insert;
CREATE TRIGGER sync_athlete_profiles_insert AFTER INSERT ON athlete_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'athleteProfile',NEW.user_id,json_object('goal',NEW.goal,'level',NEW.level,'equipment',NEW.equipment) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_athlete_profiles_update;
CREATE TRIGGER sync_athlete_profiles_update AFTER UPDATE ON athlete_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'athleteProfile',NEW.user_id,json_object('goal',NEW.goal,'level',NEW.level,'equipment',NEW.equipment) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_athlete_profiles_delete;
CREATE TRIGGER sync_athlete_profiles_delete AFTER DELETE ON athlete_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'athleteProfile',OLD.user_id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_coach_profiles_insert;
CREATE TRIGGER sync_coach_profiles_insert AFTER INSERT ON coach_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'coachProfile',NEW.user_id,json_object('specialty',NEW.specialty,'bio',NEW.bio) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_coach_profiles_update;
CREATE TRIGGER sync_coach_profiles_update AFTER UPDATE ON coach_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'coachProfile',NEW.user_id,json_object('specialty',NEW.specialty,'bio',NEW.bio) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_coach_profiles_delete;
CREATE TRIGGER sync_coach_profiles_delete AFTER DELETE ON coach_profiles BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'coachProfile',OLD.user_id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_eco_activities_insert;
CREATE TRIGGER sync_eco_activities_insert AFTER INSERT ON eco_activities BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'ecoActivity',NEW.id,json_object('activity',NEW.activity,'date',NEW.activity_day,'minutes',NEW.minutes) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_eco_activities_update;
CREATE TRIGGER sync_eco_activities_update AFTER UPDATE ON eco_activities BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'ecoActivity',NEW.id,json_object('activity',NEW.activity,'date',NEW.activity_day,'minutes',NEW.minutes) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_eco_activities_delete;
CREATE TRIGGER sync_eco_activities_delete AFTER DELETE ON eco_activities BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'ecoActivity',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_plan_assignments_insert;
CREATE TRIGGER sync_plan_assignments_insert AFTER INSERT ON plan_assignments BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.athlete_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.coach_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_plan_assignments_update;
CREATE TRIGGER sync_plan_assignments_update AFTER UPDATE ON plan_assignments BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.athlete_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.coach_id,'assignment',NEW.id,json_object('title',NEW.title,'items',json(NEW.items),'createdAt',NEW.created_at,'roomId',NEW.room_id,'coachId',NEW.coach_id,'athleteId',NEW.athlete_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_plan_assignments_delete;
CREATE TRIGGER sync_plan_assignments_delete AFTER DELETE ON plan_assignments BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.athlete_id,'assignment',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.coach_id,'assignment',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_habit_days_insert;
CREATE TRIGGER sync_habit_days_insert AFTER INSERT ON habit_days BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT h.user_id,'habitDay',NEW.habit_id||':'||NEW.day,json_object('habitId',NEW.habit_id,'date',NEW.day) FROM habits h WHERE h.id=NEW.habit_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_habit_days_delete;
CREATE TRIGGER sync_habit_days_delete AFTER DELETE ON habit_days BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT h.user_id,'habitDay',OLD.habit_id||':'||OLD.day,NULL FROM habits h WHERE h.id=OLD.habit_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_rooms_insert;
CREATE TRIGGER sync_rooms_insert AFTER INSERT ON rooms BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'room',NEW.id,json_object('title',NEW.title,'description',NEW.description,'accent',NEW.accent,'ownerId',NEW.owner_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_rooms_update;
CREATE TRIGGER sync_rooms_update AFTER UPDATE ON rooms BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.owner_id,'room',NEW.id,json_object('title',NEW.title,'description',NEW.description,'accent',NEW.accent,'ownerId',NEW.owner_id) WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT m.user_id,'room',NEW.id,json_object('title',NEW.title,'description',NEW.description,'accent',NEW.accent,'ownerId',NEW.owner_id) FROM room_members m WHERE m.room_id=NEW.id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_rooms_delete;
CREATE TRIGGER sync_rooms_delete AFTER DELETE ON rooms BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.owner_id,'room',OLD.id,NULL WHERE true ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_room_members_insert;
CREATE TRIGGER sync_room_members_insert AFTER INSERT ON room_members BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT NEW.user_id,'room',NEW.room_id,json_object('title',r.title,'description',r.description,'accent',r.accent,'ownerId',r.owner_id) FROM rooms r WHERE r.id=NEW.room_id AND r.owner_id<>NEW.user_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

DROP TRIGGER sync_room_members_delete;
CREATE TRIGGER sync_room_members_delete AFTER DELETE ON room_members BEGIN
INSERT INTO sync_records (user_id,entity,record_id,data) SELECT OLD.user_id,'room',OLD.room_id,NULL FROM rooms r WHERE r.id=OLD.room_id AND r.owner_id<>OLD.user_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;
