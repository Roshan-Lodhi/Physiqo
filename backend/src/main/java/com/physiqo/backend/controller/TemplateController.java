package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.WorkoutTemplate;
import com.physiqo.backend.repository.WorkoutTemplateRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/templates")
public class TemplateController {

    private final WorkoutTemplateRepository templateRepository;

    public TemplateController(WorkoutTemplateRepository templateRepository) {
        this.templateRepository = templateRepository;
    }

    @GetMapping
    public List<WorkoutTemplate> listTemplates() {
        String userId = SecurityUtils.getCurrentUserId();
        return templateRepository.findByUserIdOrIsPublicTrueOrderByCreatedAtDesc(userId);
    }

    @PostMapping
    public ResponseEntity<WorkoutTemplate> createTemplate(@RequestBody WorkoutTemplate template) {
        if (template.getName() == null || template.getName().isBlank()) {
            throw new BadRequestException("Template name is required");
        }
        String userId = SecurityUtils.getCurrentUserId();
        template.setId(null);
        template.setUserId(userId);
        template.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(templateRepository.save(template));
    }

    @PutMapping("/{id}")
    public WorkoutTemplate updateTemplate(@PathVariable String id, @RequestBody WorkoutTemplate incoming) {
        String userId = SecurityUtils.getCurrentUserId();
        WorkoutTemplate existing = templateRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout template not found"));

        if (incoming.getName() != null) existing.setName(incoming.getName());
        existing.setDescription(incoming.getDescription());
        if (incoming.getWorkoutType() != null) existing.setWorkoutType(incoming.getWorkoutType());
        if (incoming.getExercises() != null) existing.setExercises(incoming.getExercises());
        if (incoming.getEstimatedDuration() != null) existing.setEstimatedDuration(incoming.getEstimatedDuration());
        if (incoming.getDifficulty() != null) existing.setDifficulty(incoming.getDifficulty());
        if (incoming.getIsPublic() != null) existing.setIsPublic(incoming.getIsPublic());
        return templateRepository.save(existing);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTemplate(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        WorkoutTemplate existing = templateRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout template not found"));
        templateRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }
}
