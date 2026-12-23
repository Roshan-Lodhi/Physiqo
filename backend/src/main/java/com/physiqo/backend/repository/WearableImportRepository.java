package com.physiqo.backend.repository;

import com.physiqo.backend.model.WearableImport;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface WearableImportRepository extends MongoRepository<WearableImport, String> {
    List<WearableImport> findByUserIdOrderByImportDateDesc(String userId);
}
