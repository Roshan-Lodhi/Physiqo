package com.physiqo.backend.repository;

import com.physiqo.backend.model.MealPlan;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface MealPlanRepository extends MongoRepository<MealPlan, String> {
    List<MealPlan> findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(String userId);
    List<MealPlan> findByUserId(String userId);
}
