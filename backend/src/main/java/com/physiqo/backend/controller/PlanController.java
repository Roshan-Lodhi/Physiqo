package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.MealPlan;
import com.physiqo.backend.model.WorkoutPlan;
import com.physiqo.backend.repository.MealPlanRepository;
import com.physiqo.backend.repository.WorkoutPlanRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api")
public class PlanController {

    private final WorkoutPlanRepository workoutPlanRepository;
    private final MealPlanRepository mealPlanRepository;

    public PlanController(
            WorkoutPlanRepository workoutPlanRepository,
            MealPlanRepository mealPlanRepository
    ) {
        this.workoutPlanRepository = workoutPlanRepository;
        this.mealPlanRepository = mealPlanRepository;
    }

    @GetMapping("/workout-plans")
    public List<WorkoutPlan> getWorkoutPlans() {
        String userId = SecurityUtils.getCurrentUserId();
        List<WorkoutPlan> plans = workoutPlanRepository.findByUserIdOrderByCreatedAtDesc(userId);
        plans.sort(Comparator.comparing((WorkoutPlan p) -> Boolean.TRUE.equals(p.getIsActive())).reversed());
        return plans;
    }

    @PostMapping("/workout-plans")
    public ResponseEntity<WorkoutPlan> saveWorkoutPlan(@RequestBody WorkoutPlan plan) {
        String userId = SecurityUtils.getCurrentUserId();
        deactivateAllWorkoutPlans(userId);

        plan.setId(null);
        plan.setUserId(userId);
        plan.setIsActive(true);
        plan.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(workoutPlanRepository.save(plan));
    }

    @PutMapping("/workout-plans/{id}/activate")
    public WorkoutPlan activateWorkoutPlan(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        WorkoutPlan target = workoutPlanRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout plan not found"));

        deactivateAllWorkoutPlans(userId);
        target.setIsActive(true);
        return workoutPlanRepository.save(target);
    }

    @DeleteMapping("/workout-plans/{id}")
    public ResponseEntity<Void> deleteWorkoutPlan(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        WorkoutPlan existing = workoutPlanRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout plan not found"));
        boolean wasActive = Boolean.TRUE.equals(existing.getIsActive());
        workoutPlanRepository.delete(existing);

        if (wasActive) {
            List<WorkoutPlan> remaining = workoutPlanRepository.findByUserIdOrderByCreatedAtDesc(userId);
            if (!remaining.isEmpty()) {
                WorkoutPlan next = remaining.get(0);
                next.setIsActive(true);
                workoutPlanRepository.save(next);
            }
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/meal-plans")
    public List<MealPlan> getMealPlans() {
        String userId = SecurityUtils.getCurrentUserId();
        List<MealPlan> plans = mealPlanRepository.findByUserIdOrderByCreatedAtDesc(userId);
        plans.sort(Comparator.comparing((MealPlan p) -> Boolean.TRUE.equals(p.getIsActive())).reversed());
        return plans;
    }

    @PostMapping("/meal-plans")
    public ResponseEntity<MealPlan> saveMealPlan(@RequestBody MealPlan plan) {
        String userId = SecurityUtils.getCurrentUserId();
        deactivateAllMealPlans(userId);

        plan.setId(null);
        plan.setUserId(userId);
        plan.setIsActive(true);
        plan.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(mealPlanRepository.save(plan));
    }

    @PutMapping("/meal-plans/{id}/activate")
    public MealPlan activateMealPlan(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        MealPlan target = mealPlanRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Meal plan not found"));

        deactivateAllMealPlans(userId);
        target.setIsActive(true);
        return mealPlanRepository.save(target);
    }

    @DeleteMapping("/meal-plans/{id}")
    public ResponseEntity<Void> deleteMealPlan(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        MealPlan existing = mealPlanRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Meal plan not found"));
        boolean wasActive = Boolean.TRUE.equals(existing.getIsActive());
        mealPlanRepository.delete(existing);

        if (wasActive) {
            List<MealPlan> remaining = mealPlanRepository.findByUserIdOrderByCreatedAtDesc(userId);
            if (!remaining.isEmpty()) {
                MealPlan next = remaining.get(0);
                next.setIsActive(true);
                mealPlanRepository.save(next);
            }
        }
        return ResponseEntity.noContent().build();
    }

    private void deactivateAllWorkoutPlans(String userId) {
        List<WorkoutPlan> existing = workoutPlanRepository.findByUserId(userId);
        existing.forEach(p -> p.setIsActive(false));
        if (!existing.isEmpty()) {
            workoutPlanRepository.saveAll(existing);
        }
    }

    private void deactivateAllMealPlans(String userId) {
        List<MealPlan> existing = mealPlanRepository.findByUserId(userId);
        existing.forEach(p -> p.setIsActive(false));
        if (!existing.isEmpty()) {
            mealPlanRepository.saveAll(existing);
        }
    }
}
