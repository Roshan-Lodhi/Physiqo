package com.physiqo.backend.repository;

import com.physiqo.backend.model.MealPlan;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface MealPlanRepository extends MongoRepository<MealPlan, String> {
    List<MealPlan> findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(String userId);
    List<MealPlan> findByUserIdOrderByCreatedAtDesc(String userId);
    List<MealPlan> findByUserId(String userId);
    Optional<MealPlan> findByIdAndUserId(String id, String userId);
}
