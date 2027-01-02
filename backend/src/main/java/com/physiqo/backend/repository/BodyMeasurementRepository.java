package com.physiqo.backend.repository;

import com.physiqo.backend.model.BodyMeasurement;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface BodyMeasurementRepository extends MongoRepository<BodyMeasurement, String> {
    List<BodyMeasurement> findByUserIdOrderByDateDescCreatedAtDesc(String userId);
    List<BodyMeasurement> findByUserIdOrderByDateAscCreatedAtAsc(String userId);
    List<BodyMeasurement> findByUserIdAndDateOrderByCreatedAtDesc(String userId, String date);
    Optional<BodyMeasurement> findByIdAndUserId(String id, String userId);
}
