package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.Meal;
import com.physiqo.backend.repository.MealRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/meals")
public class MealController {

    private final MealRepository mealRepository;

    public MealController(MealRepository mealRepository) {
        this.mealRepository = mealRepository;
    }

    @GetMapping
    public List<Meal> listMeals() {
        String userId = SecurityUtils.getCurrentUserId();
        return mealRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);
    }

    @PostMapping
    public ResponseEntity<Meal> createMeal(@RequestBody Meal meal) {
        if (meal.getName() == null || meal.getName().isBlank()) {
            throw new BadRequestException("Meal name is required");
        }
        String userId = SecurityUtils.getCurrentUserId();
        meal.setId(null);
        meal.setUserId(userId);
        if (meal.getDate() == null || meal.getDate().isBlank()) {
            meal.setDate(LocalDate.now().toString());
        }
        if (meal.getMealType() == null || meal.getMealType().isBlank()) {
            meal.setMealType("breakfast");
        }
        meal.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(mealRepository.save(meal));
    }

    @PutMapping("/{id}")
    public Meal updateMeal(@PathVariable String id, @RequestBody Meal incoming) {
        String userId = SecurityUtils.getCurrentUserId();
        Meal existing = mealRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Meal not found"));

        if (incoming.getDate() != null) existing.setDate(incoming.getDate());
        if (incoming.getMealType() != null) existing.setMealType(incoming.getMealType());
        if (incoming.getName() != null) existing.setName(incoming.getName());
        if (incoming.getCalories() != null) existing.setCalories(incoming.getCalories());
        if (incoming.getProtein() != null) existing.setProtein(incoming.getProtein());
        if (incoming.getCarbs() != null) existing.setCarbs(incoming.getCarbs());
        if (incoming.getFats() != null) existing.setFats(incoming.getFats());
        if (incoming.getNotes() != null) existing.setNotes(incoming.getNotes());
        return mealRepository.save(existing);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMeal(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        Meal existing = mealRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Meal not found"));
        mealRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }
}
