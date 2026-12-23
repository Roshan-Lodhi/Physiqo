package com.physiqo.backend.repository;

import com.physiqo.backend.model.SleepLog;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface SleepLogRepository extends MongoRepository<SleepLog, String> {
    List<SleepLog> findByUserIdOrderByDateDesc(String userId);
    Optional<SleepLog> findByIdAndUserId(String id, String userId);
}
