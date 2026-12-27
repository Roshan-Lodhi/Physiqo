package com.physiqo.backend.repository;

import com.physiqo.backend.model.SharedWorkout;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface SharedWorkoutRepository extends MongoRepository<SharedWorkout, String> {
    List<SharedWorkout> findAllByOrderByCreatedAtDesc();
    void deleteByWorkoutId(String workoutId);
}
