package com.physiqo.backend.controller;

import com.physiqo.backend.model.MealPlan;
import com.physiqo.backend.model.WorkoutPlan;
import com.physiqo.backend.repository.MealPlanRepository;
import com.physiqo.backend.repository.WorkoutPlanRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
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
    public List<WorkoutPlan> getActiveWorkoutPlans() {
        String userId = SecurityUtils.getCurrentUserId();
        return workoutPlanRepository.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(userId);
    }

    @PostMapping("/workout-plans")
    public ResponseEntity<WorkoutPlan> saveWorkoutPlan(@RequestBody WorkoutPlan plan) {
        String userId = SecurityUtils.getCurrentUserId();
        List<WorkoutPlan> existing = workoutPlanRepository.findByUserId(userId);
        existing.forEach(p -> p.setIsActive(false));
        if (!existing.isEmpty()) {
            workoutPlanRepository.saveAll(existing);
        }

        plan.setId(null);
        plan.setUserId(userId);
        plan.setIsActive(true);
        plan.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(workoutPlanRepository.save(plan));
    }

    @GetMapping("/meal-plans")
    public List<MealPlan> getActiveMealPlans() {
        String userId = SecurityUtils.getCurrentUserId();
        return mealPlanRepository.findByUserIdAndIsActiveTrueOrderByCreatedAtDesc(userId);
    }

    @PostMapping("/meal-plans")
    public ResponseEntity<MealPlan> saveMealPlan(@RequestBody MealPlan plan) {
        String userId = SecurityUtils.getCurrentUserId();
        List<MealPlan> existing = mealPlanRepository.findByUserId(userId);
        existing.forEach(p -> p.setIsActive(false));
        if (!existing.isEmpty()) {
            mealPlanRepository.saveAll(existing);
        }

        plan.setId(null);
        plan.setUserId(userId);
        plan.setIsActive(true);
        plan.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(mealPlanRepository.save(plan));
    }
}
