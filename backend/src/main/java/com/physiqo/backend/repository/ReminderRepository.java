package com.physiqo.backend.repository;

import com.physiqo.backend.model.Reminder;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ReminderRepository extends MongoRepository<Reminder, String> {
    List<Reminder> findByUserIdOrderByTimeAsc(String userId);
    Optional<Reminder> findByIdAndUserId(String id, String userId);
}
