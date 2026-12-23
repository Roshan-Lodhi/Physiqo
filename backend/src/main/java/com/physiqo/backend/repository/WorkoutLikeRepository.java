package com.physiqo.backend.repository;

import com.physiqo.backend.model.WorkoutLike;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface WorkoutLikeRepository extends MongoRepository<WorkoutLike, String> {
    List<WorkoutLike> findByUserId(String userId);
    Optional<WorkoutLike> findByUserIdAndSharedWorkoutId(String userId, String sharedWorkoutId);
}
