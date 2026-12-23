package com.physiqo.backend.controller;

import com.physiqo.backend.model.ExerciseItem;
import com.physiqo.backend.repository.ExerciseItemRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/exercises")
public class ExerciseController {

    private final ExerciseItemRepository exerciseRepository;

    public ExerciseController(ExerciseItemRepository exerciseRepository) {
        this.exerciseRepository = exerciseRepository;
    }

    @GetMapping
    public List<ExerciseItem> listExercises() {
        return exerciseRepository.findAllByOrderByNameAsc();
    }
}
