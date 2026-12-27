package com.physiqo.backend.repository;

import com.physiqo.backend.model.WeightLog;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface WeightLogRepository extends MongoRepository<WeightLog, String> {
    List<WeightLog> findByUserIdOrderByDateAscCreatedAtAsc(String userId);
    Optional<WeightLog> findByIdAndUserId(String id, String userId);
}
