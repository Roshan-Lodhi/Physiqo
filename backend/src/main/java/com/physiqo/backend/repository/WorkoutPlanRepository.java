package com.physiqo.backend.repository;

import com.physiqo.backend.model.WorkoutPlan;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface WorkoutPlanRepository extends MongoRepository<WorkoutPlan, String> {
    List<WorkoutPlan> findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(String userId);
    List<WorkoutPlan> findByUserId(String userId);
}
