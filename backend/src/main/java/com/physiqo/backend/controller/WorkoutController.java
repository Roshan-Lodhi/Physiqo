package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.PersonalRecord;
import com.physiqo.backend.model.Workout;
import com.physiqo.backend.repository.SharedWorkoutRepository;
import com.physiqo.backend.repository.WorkoutRepository;
import com.physiqo.backend.security.SecurityUtils;
import com.physiqo.backend.service.PersonalRecordService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/workouts")
public class WorkoutController {

    private final WorkoutRepository workoutRepository;
    private final SharedWorkoutRepository sharedWorkoutRepository;
    private final PersonalRecordService prService;

    public WorkoutController(
            WorkoutRepository workoutRepository,
            SharedWorkoutRepository sharedWorkoutRepository,
            PersonalRecordService prService
    ) {
        this.workoutRepository = workoutRepository;
        this.sharedWorkoutRepository = sharedWorkoutRepository;
        this.prService = prService;
    }

    @GetMapping
    public List<Workout> listWorkouts() {
        String userId = SecurityUtils.getCurrentUserId();
        return workoutRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);
    }

    @PostMapping
    public ResponseEntity<Workout> createWorkout(@RequestBody Workout workout) {
        if (workout.getName() == null || workout.getName().isBlank()) {
            throw new BadRequestException("Workout name is required");
        }
        String userId = SecurityUtils.getCurrentUserId();
        workout.setId(null);
        workout.setUserId(userId);
        if (workout.getDate() == null || workout.getDate().isBlank()) {
            workout.setDate(LocalDate.now().toString());
        }
        if (workout.getWorkoutType() == null || workout.getWorkoutType().isBlank()) {
            workout.setWorkoutType("strength");
        }
        normalizeDuration(workout);
        workout.setTotalVolume(prService.computeWorkoutVolume(workout));
        workout.setCreatedAt(Instant.now());

        Workout saved = workoutRepository.save(workout);
        List<PersonalRecord> prs = prService.syncPrsForWorkout(saved);
        saved.setDetectedPrs(prs);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public Workout updateWorkout(@PathVariable String id, @RequestBody Workout incoming) {
        String userId = SecurityUtils.getCurrentUserId();
        Workout existing = workoutRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout not found"));

        if (incoming.getDate() != null) existing.setDate(incoming.getDate());
        if (incoming.getWorkoutType() != null) existing.setWorkoutType(incoming.getWorkoutType());
        if (incoming.getName() != null) existing.setName(incoming.getName());
        if (incoming.getDuration() != null) existing.setDuration(incoming.getDuration());
        if (incoming.getDurationSeconds() != null) existing.setDurationSeconds(incoming.getDurationSeconds());
        if (incoming.getCaloriesBurned() != null) existing.setCaloriesBurned(incoming.getCaloriesBurned());
        if (incoming.getDifficulty() != null) existing.setDifficulty(incoming.getDifficulty());
        if (incoming.getNotes() != null) existing.setNotes(incoming.getNotes());
        if (incoming.getWorkoutNotes() != null) existing.setWorkoutNotes(incoming.getWorkoutNotes());
        if (incoming.getDistanceKm() != null) existing.setDistanceKm(incoming.getDistanceKm());
        if (incoming.getExercises() != null) existing.setExercises(incoming.getExercises());

        normalizeDuration(existing);
        existing.setTotalVolume(prService.computeWorkoutVolume(existing));
        Workout saved = workoutRepository.save(existing);
        List<PersonalRecord> prs = prService.syncPrsForWorkout(saved);
        saved.setDetectedPrs(prs);
        return saved;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWorkout(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        Workout existing = workoutRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout not found"));
        sharedWorkoutRepository.deleteByWorkoutId(id);
        prService.deletePrsForWorkout(userId, id);
        workoutRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }

    private void normalizeDuration(Workout workout) {
        int sec = workout.getDurationSeconds() != null ? workout.getDurationSeconds() : 0;
        int min = workout.getDuration() != null ? workout.getDuration() : 0;
        if (sec > 0 && min <= 0) {
            workout.setDuration(Math.max(1, (int) Math.round(sec / 60.0)));
        } else if (min > 0 && sec <= 0) {
            workout.setDurationSeconds(min * 60);
        }
    }
}
