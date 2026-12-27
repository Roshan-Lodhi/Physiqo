package com.physiqo.backend.controller;

import com.physiqo.backend.model.Goal;
import com.physiqo.backend.model.Meal;
import com.physiqo.backend.model.UserAccount;
import com.physiqo.backend.model.WaterIntake;
import com.physiqo.backend.model.Workout;
import com.physiqo.backend.repository.GoalRepository;
import com.physiqo.backend.repository.MealRepository;
import com.physiqo.backend.repository.UserAccountRepository;
import com.physiqo.backend.repository.WaterIntakeRepository;
import com.physiqo.backend.repository.WorkoutRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.function.Predicate;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final MealRepository mealRepository;
    private final WaterIntakeRepository waterRepository;
    private final WorkoutRepository workoutRepository;
    private final GoalRepository goalRepository;
    private final UserAccountRepository userRepository;

    public DashboardController(
            MealRepository mealRepository,
            WaterIntakeRepository waterRepository,
            WorkoutRepository workoutRepository,
            GoalRepository goalRepository,
            UserAccountRepository userRepository
    ) {
        this.mealRepository = mealRepository;
        this.waterRepository = waterRepository;
        this.workoutRepository = workoutRepository;
        this.goalRepository = goalRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/streak")
    public Map<String, Object> getStreak(@RequestParam(required = false) String date) {
        String userId = SecurityUtils.getCurrentUserId();
        LocalDate today = (date != null && !date.isBlank()) ? LocalDate.parse(date) : LocalDate.now();
        String todayStr = today.toString();

        UserAccount user = userRepository.findById(userId).orElse(null);
        Goal goal = goalRepository.findByUserId(userId).orElse(null);

        int calorieTarget = (goal != null && goal.getTargetCalories() != null && goal.getTargetCalories() > 0)
                ? goal.getTargetCalories() : 2000;
        int waterTarget = (user != null && user.getDailyWaterGoal() != null && user.getDailyWaterGoal() > 0)
                ? user.getDailyWaterGoal() : 2000;
        int weeklyWorkoutTarget = (goal != null && goal.getWeeklyWorkouts() != null && goal.getWeeklyWorkouts() > 0)
                ? goal.getWeeklyWorkouts() : 3;

        Map<String, Integer> caloriesByDate = new HashMap<>();
        for (Meal m : mealRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId)) {
            if (m.getDate() != null) {
                caloriesByDate.merge(m.getDate(), m.getCalories() != null ? m.getCalories() : 0, Integer::sum);
            }
        }

        Map<String, Integer> waterByDate = new HashMap<>();
        for (WaterIntake w : waterRepository.findByUserIdOrderByTimeLoggedDesc(userId)) {
            if (w.getDate() != null) {
                waterByDate.merge(w.getDate(), w.getAmountMl() != null ? w.getAmountMl() : 0, Integer::sum);
            }
        }

        Map<String, Integer> workoutsByDate = new HashMap<>();
        for (Workout wo : workoutRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId)) {
            if (wo.getDate() != null) {
                workoutsByDate.merge(wo.getDate(), 1, Integer::sum);
            }
        }

        Set<String> allDates = new HashSet<>();
        allDates.addAll(caloriesByDate.keySet());
        allDates.addAll(waterByDate.keySet());
        allDates.addAll(workoutsByDate.keySet());

        int calorieStreak = computeStreak(today, d -> caloriesByDate.getOrDefault(d, 0) > 0);
        int waterStreak = computeStreak(today, d -> waterByDate.getOrDefault(d, 0) > 0);
        int workoutStreak = computeStreak(today, d -> workoutsByDate.getOrDefault(d, 0) > 0);
        int overallStreak = computeStreak(today, allDates::contains);

        int completedPillars = 0;
        int activeDaysLast7 = 0;
        for (int i = 0; i < 7; i++) {
            String d = today.minusDays(i).toString();
            boolean hasMeal = caloriesByDate.getOrDefault(d, 0) > 0;
            boolean hasWater = waterByDate.getOrDefault(d, 0) > 0;
            boolean hasWorkout = workoutsByDate.getOrDefault(d, 0) > 0;
            if (hasMeal) completedPillars++;
            if (hasWater) completedPillars++;
            if (hasWorkout) completedPillars++;
            if (hasMeal || hasWater || hasWorkout) activeDaysLast7++;
        }
        int consistencyScore = Math.min(100, (int) Math.round((completedPillars * 100.0) / 21.0));

        int todayCal = caloriesByDate.getOrDefault(todayStr, 0);
        int todayWater = waterByDate.getOrDefault(todayStr, 0);
        int todayWorkouts = workoutsByDate.getOrDefault(todayStr, 0);

        Map<String, Object> todayStatus = new LinkedHashMap<>();
        todayStatus.put("caloriesLogged", todayCal);
        todayStatus.put("calorieGoalMet", todayCal >= calorieTarget * 0.8);
        todayStatus.put("mealLogged", todayCal > 0);
        todayStatus.put("waterLoggedMl", todayWater);
        todayStatus.put("waterGoalMet", todayWater >= waterTarget);
        todayStatus.put("waterLogged", todayWater > 0);
        todayStatus.put("workoutsLogged", todayWorkouts);
        todayStatus.put("workoutLogged", todayWorkouts > 0);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("overallStreakDays", overallStreak);
        response.put("calorieStreakDays", calorieStreak);
        response.put("waterStreakDays", waterStreak);
        response.put("workoutStreakDays", workoutStreak);
        response.put("consistencyScore", consistencyScore);
        response.put("activeDaysLast7", activeDaysLast7);
        response.put("calorieTarget", calorieTarget);
        response.put("waterTarget", waterTarget);
        response.put("weeklyWorkoutTarget", weeklyWorkoutTarget);
        response.put("todayStatus", todayStatus);
        return response;
    }

    private int computeStreak(LocalDate today, Predicate<String> isActiveDay) {
        LocalDate cursor = isActiveDay.test(today.toString()) ? today : today.minusDays(1);
        int streak = 0;
        for (int i = 0; i < 365; i++) {
            if (isActiveDay.test(cursor.minusDays(i).toString())) {
                streak++;
            } else {
                break;
            }
        }
        return streak;
    }
}
