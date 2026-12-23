package com.physiqo.backend.controller;

import com.physiqo.backend.model.Goal;
import com.physiqo.backend.repository.GoalRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/goals")
public class GoalController {

    private final GoalRepository goalRepository;

    public GoalController(GoalRepository goalRepository) {
        this.goalRepository = goalRepository;
    }

    @GetMapping
    public Goal getMyGoals() {
        String userId = SecurityUtils.getCurrentUserId();
        return goalRepository.findByUserId(userId).orElseGet(() -> {
            Goal defaultGoal = new Goal();
            defaultGoal.setUserId(userId);
            return defaultGoal;
        });
    }

    @PostMapping
    public Goal createOrUpdateGoals(@RequestBody Goal incoming) {
        return upsert(incoming);
    }

    @PutMapping
    public Goal updateGoals(@RequestBody Goal incoming) {
        return upsert(incoming);
    }

    @PutMapping("/{id}")
    public Goal updateGoalsById(@PathVariable String id, @RequestBody Goal incoming) {
        return upsert(incoming);
    }

    private Goal upsert(Goal incoming) {
        String userId = SecurityUtils.getCurrentUserId();
        Goal goal = goalRepository.findByUserId(userId).orElseGet(Goal::new);
        goal.setUserId(userId);
        if (incoming.getGoalType() != null) goal.setGoalType(incoming.getGoalType());
        if (incoming.getTargetCalories() != null) goal.setTargetCalories(incoming.getTargetCalories());
        if (incoming.getTargetProtein() != null) goal.setTargetProtein(incoming.getTargetProtein());
        if (incoming.getTargetCarbs() != null) goal.setTargetCarbs(incoming.getTargetCarbs());
        if (incoming.getTargetFats() != null) goal.setTargetFats(incoming.getTargetFats());
        if (incoming.getWeeklyWorkouts() != null) goal.setWeeklyWorkouts(incoming.getWeeklyWorkouts());
        goal.setUpdatedAt(Instant.now());
        return goalRepository.save(goal);
    }
}
