package com.physiqo.backend.repository;

import com.physiqo.backend.model.ExerciseItem;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ExerciseItemRepository extends MongoRepository<ExerciseItem, String> {
    List<ExerciseItem> findAllByOrderByNameAsc();
}
