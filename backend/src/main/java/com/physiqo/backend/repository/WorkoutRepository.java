package com.physiqo.backend.repository;

import com.physiqo.backend.model.Workout;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface WorkoutRepository extends MongoRepository<Workout, String> {
    List<Workout> findByUserIdOrderByDateDescCreatedAtDesc(String userId);
    Optional<Workout> findByIdAndUserId(String id, String userId);
}
