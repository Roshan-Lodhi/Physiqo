package com.physiqo.backend.repository;

import com.physiqo.backend.model.WorkoutPlan;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface WorkoutPlanRepository extends MongoRepository<WorkoutPlan, String> {
    List<WorkoutPlan> findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(String userId);
    List<WorkoutPlan> findByUserIdOrderByCreatedAtDesc(String userId);
    List<WorkoutPlan> findByUserId(String userId);
    Optional<WorkoutPlan> findByIdAndUserId(String id, String userId);
}
