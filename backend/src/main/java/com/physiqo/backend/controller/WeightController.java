package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.Goal;
import com.physiqo.backend.model.UserAccount;
import com.physiqo.backend.model.WeightLog;
import com.physiqo.backend.repository.GoalRepository;
import com.physiqo.backend.repository.UserAccountRepository;
import com.physiqo.backend.repository.WeightLogRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/weights")
public class WeightController {

    private final WeightLogRepository weightRepository;
    private final UserAccountRepository userRepository;
    private final GoalRepository goalRepository;

    public WeightController(
            WeightLogRepository weightRepository,
            UserAccountRepository userRepository,
            GoalRepository goalRepository
    ) {
        this.weightRepository = weightRepository;
        this.userRepository = userRepository;
        this.goalRepository = goalRepository;
    }

    @GetMapping
    public List<WeightLog> listWeights() {
        String userId = SecurityUtils.getCurrentUserId();
        return weightRepository.findByUserIdOrderByDateAscCreatedAtAsc(userId);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> logWeight(@RequestBody WeightLog incoming) {
        if (incoming.getWeight() == null || incoming.getWeight() <= 0) {
            throw new BadRequestException("Weight must be greater than 0");
        }
        String userId = SecurityUtils.getCurrentUserId();

        WeightLog entry = new WeightLog();
        entry.setUserId(userId);
        entry.setWeight(incoming.getWeight());
        entry.setDate((incoming.getDate() != null && !incoming.getDate().isBlank())
                ? incoming.getDate() : LocalDate.now().toString());
        entry.setNotes(incoming.getNotes());
        entry.setCreatedAt(Instant.now());
        entry = weightRepository.save(entry);

        UserAccount user = userRepository.findById(userId).orElse(null);
        if (user != null) {
            user.setCurrentWeight(entry.getWeight());
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);
        }

        Map<String, Object> recalc = recalculateTargets(userId, user, entry.getWeight());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("entry", entry);
        result.put("currentWeight", entry.getWeight());
        result.put("tdee", recalc.get("tdee"));
        result.put("goal", recalc.get("goal"));
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWeight(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        WeightLog existing = weightRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Weight entry not found"));
        weightRepository.delete(existing);

        List<WeightLog> remaining = weightRepository.findByUserIdOrderByDateAscCreatedAtAsc(userId);
        if (!remaining.isEmpty()) {
            Double latestWeight = remaining.get(remaining.size() - 1).getWeight();
            UserAccount user = userRepository.findById(userId).orElse(null);
            if (user != null && latestWeight != null) {
                user.setCurrentWeight(latestWeight);
                user.setUpdatedAt(Instant.now());
                userRepository.save(user);
                recalculateTargets(userId, user, latestWeight);
            }
        }
        return ResponseEntity.noContent().build();
    }

    private Map<String, Object> recalculateTargets(String userId, UserAccount user, double weightKg) {
        double height = (user != null && user.getHeight() != null && user.getHeight() > 0) ? user.getHeight() : 170.0;
        int age = (user != null && user.getAge() != null && user.getAge() > 0) ? user.getAge() : 25;
        String gender = (user != null && user.getGender() != null) ? user.getGender() : "male";
        String activity = (user != null && user.getActivityLevel() != null) ? user.getActivityLevel() : "moderate";

        double bmr = "female".equalsIgnoreCase(gender)
                ? (10.0 * weightKg + 6.25 * height - 5.0 * age - 161.0)
                : (10.0 * weightKg + 6.25 * height - 5.0 * age + 5.0);

        double multiplier = switch (activity) {
            case "sedentary" -> 1.2;
            case "light" -> 1.375;
            case "active" -> 1.725;
            case "very_active", "veryActive" -> 1.9;
            default -> 1.55;
        };

        int tdee = (int) Math.round(bmr * multiplier);

        Goal goal = goalRepository.findByUserId(userId).orElseGet(() -> {
            Goal g = new Goal();
            g.setUserId(userId);
            g.setGoalType("maintenance");
            return g;
        });

        String goalType = goal.getGoalType() != null ? goal.getGoalType() : "maintenance";
        int targetCalories = switch (goalType) {
            case "lose", "weight_loss" -> Math.max(1200, tdee - 500);
            case "gain", "muscle_gain" -> tdee + 300;
            default -> tdee;
        };

        int targetProtein = (int) Math.round(weightKg * 2.0);
        int targetFats = (int) Math.round((targetCalories * 0.25) / 9.0);
        int targetCarbs = (int) Math.max(0, Math.round((targetCalories - targetProtein * 4.0 - targetFats * 9.0) / 4.0));

        goal.setTargetCalories(targetCalories);
        goal.setTargetProtein(targetProtein);
        goal.setTargetCarbs(targetCarbs);
        goal.setTargetFats(targetFats);
        goal.setUpdatedAt(Instant.now());
        goal = goalRepository.save(goal);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("tdee", tdee);
        out.put("goal", goal);
        return out;
    }
}
