-- Reconstructed from the deployed schema for offline verification.

CREATE UNIQUE INDEX workout_set_identity ON workout_sets(id,workout_id);

CREATE TRIGGER sync_workout_sets_insert AFTER INSERT ON workout_sets BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT w.user_id,'workoutSet',NEW.workout_id||':'||NEW.id,
 json_object('workoutId',NEW.workout_id,'exerciseId',NEW.exercise_id,'reps',NEW.reps,'weightGrams',NEW.weight_grams,'createdAt',NEW.created_at)
 FROM workouts w WHERE w.id=NEW.workout_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_workout_sets_update AFTER UPDATE ON workout_sets BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data)
 SELECT w.user_id,'workoutSet',NEW.workout_id||':'||NEW.id,
 json_object('workoutId',NEW.workout_id,'exerciseId',NEW.exercise_id,'reps',NEW.reps,'weightGrams',NEW.weight_grams,'createdAt',NEW.created_at)
 FROM workouts w WHERE w.id=NEW.workout_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_workout_sets_delete AFTER DELETE ON workout_sets BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data) SELECT w.user_id,'workoutSet',OLD.workout_id||':'||OLD.id,NULL
 FROM workouts w WHERE w.id=OLD.workout_id ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_workout_sets_cleanup BEFORE DELETE ON workouts BEGIN
 DELETE FROM workout_sets WHERE workout_id=OLD.id;
END;

CREATE TRIGGER sync_nutrition_insert AFTER INSERT ON nutrition_entries BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data) VALUES(NEW.user_id,'nutritionEntry',NEW.id,
 json_object('date',NEW.day,'title',NEW.title,'kcal',NEW.kcal,'proteinGrams',NEW.protein_g,'carbGrams',NEW.carbs_g,'fatGrams',NEW.fat_g,'createdAt',NEW.created_at))
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_nutrition_update AFTER UPDATE ON nutrition_entries BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data) VALUES(NEW.user_id,'nutritionEntry',NEW.id,
 json_object('date',NEW.day,'title',NEW.title,'kcal',NEW.kcal,'proteinGrams',NEW.protein_g,'carbGrams',NEW.carbs_g,'fatGrams',NEW.fat_g,'createdAt',NEW.created_at))
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;

CREATE TRIGGER sync_nutrition_delete AFTER DELETE ON nutrition_entries BEGIN
 INSERT INTO sync_records(user_id,entity,record_id,data) SELECT OLD.user_id,'nutritionEntry',OLD.id,NULL WHERE EXISTS (SELECT 1 FROM users WHERE id=OLD.user_id)
 ON CONFLICT(user_id,entity,record_id) DO UPDATE SET seq=excluded.seq,data=excluded.data;
END;
