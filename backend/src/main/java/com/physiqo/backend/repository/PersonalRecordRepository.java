package com.physiqo.backend.repository;

import com.physiqo.backend.model.PersonalRecord;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface PersonalRecordRepository extends MongoRepository<PersonalRecord, String> {
    List<PersonalRecord> findByUserIdOrderByDateDescCreatedAtDesc(String userId);
    List<PersonalRecord> findByUserIdAndExerciseKeyAndMetricType(String userId, String exerciseKey, String metricType);
    Optional<PersonalRecord> findByIdAndUserId(String id, String userId);
    Optional<PersonalRecord> findByDedupKey(String dedupKey);
    void deleteByUserIdAndWorkoutId(String userId, String workoutId);
}
