package com.physiqo.backend.repository;

import com.physiqo.backend.model.ProgressPhoto;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ProgressPhotoRepository extends MongoRepository<ProgressPhoto, String> {
    List<ProgressPhoto> findByUserIdOrderByDateDescCreatedAtDesc(String userId);
    Optional<ProgressPhoto> findByIdAndUserId(String id, String userId);
}
