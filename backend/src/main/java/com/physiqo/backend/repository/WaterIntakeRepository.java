package com.physiqo.backend.repository;

import com.physiqo.backend.model.WaterIntake;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface WaterIntakeRepository extends MongoRepository<WaterIntake, String> {
    List<WaterIntake> findByUserIdOrderByTimeLoggedDesc(String userId);
    List<WaterIntake> findByUserIdAndDateOrderByTimeLoggedDesc(String userId, String date);
    Optional<WaterIntake> findByIdAndUserId(String id, String userId);
}
