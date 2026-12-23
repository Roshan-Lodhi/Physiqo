package com.physiqo.backend.repository;

import com.physiqo.backend.model.Meal;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface MealRepository extends MongoRepository<Meal, String> {
    List<Meal> findByUserIdOrderByDateDescCreatedAtDesc(String userId);
    Optional<Meal> findByIdAndUserId(String id, String userId);
}
