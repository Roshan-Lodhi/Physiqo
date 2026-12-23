package com.physiqo.backend.repository;

import com.physiqo.backend.model.WorkoutTemplate;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface WorkoutTemplateRepository extends MongoRepository<WorkoutTemplate, String> {
    List<WorkoutTemplate> findByUserIdOrIsPublicTrueOrderByCreatedAtDesc(String userId);
    Optional<WorkoutTemplate> findByIdAndUserId(String id, String userId);
}
