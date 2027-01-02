package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.model.*;
import com.physiqo.backend.repository.*;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.WeekFields;
import java.util.*;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final UserAccountRepository userRepository;
    private final GoalRepository goalRepository;
    private final WorkoutRepository workoutRepository;
    private final MealRepository mealRepository;
    private final WeightLogRepository weightRepository;
    private final BodyMeasurementRepository measurementRepository;
    private final PersonalRecordRepository prRepository;

    public AnalyticsController(
            UserAccountRepository userRepository,
            GoalRepository goalRepository,
            WorkoutRepository workoutRepository,
            MealRepository mealRepository,
            WeightLogRepository weightRepository,
            BodyMeasurementRepository measurementRepository,
            PersonalRecordRepository prRepository
    ) {
        this.userRepository = userRepository;
        this.goalRepository = goalRepository;
        this.workoutRepository = workoutRepository;
        this.mealRepository = mealRepository;
        this.weightRepository = weightRepository;
        this.measurementRepository = measurementRepository;
        this.prRepository = prRepository;
    }

    @GetMapping("/progress")
    public Map<String, Object> getProgressAnalytics(
            @RequestParam(defaultValue = "monthly") String range,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String exercise
    ) {
        String userId = SecurityUtils.getCurrentUserId();
        DateWindow window = resolveWindow(range, startDate, endDate);

        UserAccount user = userRepository.findById(userId).orElse(null);
        Goal goal = goalRepository.findByUserId(userId).orElse(null);

        List<Workout> allWorkouts = workoutRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);
        List<Meal> allMeals = mealRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);
        List<WeightLog> allWeights = weightRepository.findByUserIdOrderByDateAscCreatedAtAsc(userId);
        List<BodyMeasurement> allMeasurements = measurementRepository.findByUserIdOrderByDateAscCreatedAtAsc(userId);
        List<PersonalRecord> allPrs = prRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);

        List<Workout> workouts = filterByWindow(allWorkouts, Workout::getDate, window);
        List<Meal> meals = filterByWindow(allMeals, Meal::getDate, window);
        List<WeightLog> weights = filterByWindow(allWeights, WeightLog::getDate, window);
        List<BodyMeasurement> measurements = filterByWindow(allMeasurements, BodyMeasurement::getDate, window);
        List<PersonalRecord> prsInRange = filterByWindow(allPrs, PersonalRecord::getDate, window);

        // 1. Unified weight series across weight_logs + body_measurements (sorted ascending)
        TreeMap<String, Double> weightByDate = new TreeMap<>();
        for (WeightLog wl : weights) {
            if (wl.getDate() != null && wl.getWeight() != null) {
                weightByDate.put(wl.getDate(), round2(wl.getWeight()));
            }
        }
        for (BodyMeasurement bm : measurements) {
            if (bm.getDate() != null && bm.getWeightKg() != null) {
                weightByDate.put(bm.getDate(), round2(bm.getWeightKg()));
            }
        }
        List<Map<String, Object>> weightSeries = new ArrayList<>();
        for (Map.Entry<String, Double> entry : weightByDate.entrySet()) {
            weightSeries.add(Map.of("date", entry.getKey(), "weightKg", entry.getValue()));
        }

        // Compute currentWeight across all-time records or user profile
        Double currentWeight = resolveLatestWeight(allWeights, allMeasurements, user);
        Double weightDelta = null;
        if (weightSeries.size() >= 2) {
            double first = ((Number) weightSeries.get(0).get("weightKg")).doubleValue();
            double last = ((Number) weightSeries.get(weightSeries.size() - 1).get("weightKg")).doubleValue();
            weightDelta = round2(last - first);
        }

        // 2. Measurement series
        List<Map<String, Object>> measurementSeries = new ArrayList<>();
        for (BodyMeasurement bm : measurements) {
            Map<String, Object> point = new LinkedHashMap<>();
            point.put("date", bm.getDate());
            point.put("weightKg", bm.getWeightKg());
            point.put("chestCm", bm.getChestCm());
            point.put("waistCm", bm.getWaistCm());
            point.put("abdomenCm", bm.getAbdomenCm());
            point.put("hipsCm", bm.getHipsCm());
            point.put("leftArmCm", bm.getLeftArmCm());
            point.put("rightArmCm", bm.getRightArmCm());
            point.put("thighCm", bm.getThighCm());
            measurementSeries.add(point);
        }

        BodyMeasurement latestMeasurement = allMeasurements.isEmpty()
                ? null
                : allMeasurements.get(allMeasurements.size() - 1);

        // 3 & 4 & 6: Workout frequency, duration & training volume series (sorted ascending by date)
        List<Workout> workoutsAsc = new ArrayList<>(workouts);
        workoutsAsc.sort(Comparator.comparing(w -> w.getDate() != null ? w.getDate() : ""));

        boolean groupWeekly = "3m".equalsIgnoreCase(range)
                || "6m".equalsIgnoreCase(range)
                || "yearly".equalsIgnoreCase(range);

        TreeMap<String, Integer> freqByPeriod = new TreeMap<>();
        TreeMap<String, Integer> durationByDate = new TreeMap<>();
        TreeMap<String, Integer> caloriesByDate = new TreeMap<>();
        TreeMap<String, Double> volumeByDate = new TreeMap<>();

        int totalDurationMin = 0;
        int totalCaloriesBurned = 0;
        double totalTrainingVolume = 0.0;

        Set<String> availableExercises = new LinkedHashSet<>();

        for (Workout w : workoutsAsc) {
            String d = w.getDate() != null ? w.getDate() : LocalDate.now().toString();
            String periodKey = groupWeekly ? toIsoWeekLabel(d) : d;
            freqByPeriod.merge(periodKey, 1, Integer::sum);

            int dur = w.getDuration() != null ? w.getDuration() : 0;
            int cal = w.getCaloriesBurned() != null ? w.getCaloriesBurned() : 0;
            double vol = w.getTotalVolume() != null ? w.getTotalVolume() : 0.0;

            totalDurationMin += dur;
            totalCaloriesBurned += cal;
            totalTrainingVolume += vol;

            durationByDate.merge(d, dur, Integer::sum);
            caloriesByDate.merge(d, cal, Integer::sum);
            if (vol > 0) {
                volumeByDate.merge(d, vol, Double::sum);
            }

            if (w.getExercises() != null) {
                for (Workout.ExerciseEntry ex : w.getExercises()) {
                    if (ex.getName() != null && !ex.getName().isBlank()) {
                        availableExercises.add(ex.getName().trim());
                    }
                }
            }
        }
        for (PersonalRecord pr : allPrs) {
            if (pr.getExercise() != null && !pr.getExercise().isBlank()) {
                availableExercises.add(pr.getExercise().trim());
            }
        }

        List<Map<String, Object>> workoutFrequencySeries = new ArrayList<>();
        for (Map.Entry<String, Integer> e : freqByPeriod.entrySet()) {
            workoutFrequencySeries.add(Map.of("period", e.getKey(), "count", e.getValue()));
        }

        List<Map<String, Object>> workoutDurationSeries = new ArrayList<>();
        for (Map.Entry<String, Integer> e : durationByDate.entrySet()) {
            workoutDurationSeries.add(Map.of(
                    "date", e.getKey(),
                    "minutes", e.getValue(),
                    "caloriesBurned", caloriesByDate.getOrDefault(e.getKey(), 0)
            ));
        }

        List<Map<String, Object>> trainingVolumeSeries = new ArrayList<>();
        for (Map.Entry<String, Double> e : volumeByDate.entrySet()) {
            trainingVolumeSeries.add(Map.of(
                    "date", e.getKey(),
                    "volumeKg", round2(e.getValue())
            ));
        }

        // 5. Exercise Strength Progression Series
        String selectedExercise = (exercise != null && !exercise.isBlank())
                ? exercise.trim()
                : (availableExercises.isEmpty() ? null : availableExercises.iterator().next());

        List<Map<String, Object>> exerciseStrengthSeries = buildExerciseStrengthSeries(
                workoutsAsc, allPrs, selectedExercise, window
        );

        int totalCaloriesConsumed = meals.stream()
                .mapToInt(m -> m.getCalories() != null ? m.getCalories() : 0)
                .sum();

        // Honest Goal Progress (no fabricated completion guarantees)
        Map<String, Object> goalProgress = buildHonestGoalProgress(
                user, goal, currentWeight, allWeights, allMeasurements, allWorkouts
        );

        // Real data-driven summaries
        List<String> summaries = buildRealSummaries(
                window,
                workouts.size(),
                totalDurationMin,
                round2(totalTrainingVolume),
                weightDelta,
                prsInRange.size(),
                totalCaloriesConsumed,
                totalCaloriesBurned
        );

        Map<String, Object> overview = new LinkedHashMap<>();
        overview.put("currentWeight", currentWeight);
        overview.put("weightDelta", weightDelta);
        overview.put("latestMeasurements", latestMeasurement);
        overview.put("totalWorkouts", workouts.size());
        overview.put("totalDurationMinutes", totalDurationMin);
        overview.put("totalCaloriesBurned", totalCaloriesBurned);
        overview.put("totalCaloriesConsumed", totalCaloriesConsumed);
        overview.put("totalTrainingVolume", round2(totalTrainingVolume));
        overview.put("totalPrsAllTime", allPrs.size());
        overview.put("prsInRange", prsInRange.size());

        Map<String, Object> charts = new LinkedHashMap<>();
        charts.put("weightSeries", weightSeries);
        charts.put("measurementSeries", measurementSeries);
        charts.put("workoutFrequencySeries", workoutFrequencySeries);
        charts.put("workoutDurationSeries", workoutDurationSeries);
        charts.put("exerciseStrengthSeries", exerciseStrengthSeries);
        charts.put("trainingVolumeSeries", trainingVolumeSeries);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("range", range);
        response.put("startDate", window.start);
        response.put("endDate", window.end);
        response.put("selectedExercise", selectedExercise);
        response.put("availableExercises", new ArrayList<>(availableExercises));
        response.put("overview", overview);
        response.put("goalProgress", goalProgress);
        response.put("charts", charts);
        response.put("summaries", summaries);
        return response;
    }

    private List<Map<String, Object>> buildExerciseStrengthSeries(
            List<Workout> workoutsAsc,
            List<PersonalRecord> allPrs,
            String selectedExercise,
            DateWindow window
    ) {
        if (selectedExercise == null || selectedExercise.isBlank()) return List.of();
        String targetKey = selectedExercise.trim().toLowerCase().replaceAll("\\s+", " ");
        TreeMap<String, Map<String, Object>> byDate = new TreeMap<>();

        for (Workout w : workoutsAsc) {
            if (w.getExercises() == null) continue;
            for (Workout.ExerciseEntry ex : w.getExercises()) {
                if (ex.getName() == null) continue;
                String exKey = ex.getName().trim().toLowerCase().replaceAll("\\s+", " ");
                if (!exKey.equals(targetKey) || ex.getSets() == null) continue;

                double maxWeight = 0.0;
                int maxReps = 0;
                double vol = 0.0;
                for (Workout.SetEntry s : ex.getSets()) {
                    if (Boolean.FALSE.equals(s.getCompleted())) continue;
                    double wt = s.getWeight() != null ? s.getWeight() : 0.0;
                    int rp = s.getReps() != null ? s.getReps() : 0;
                    if (wt > maxWeight) maxWeight = wt;
                    if (rp > maxReps) maxReps = rp;
                    if (wt > 0 && rp > 0) vol += wt * rp;
                }
                if (maxWeight > 0 || maxReps > 0) {
                    Map<String, Object> existing = byDate.getOrDefault(w.getDate(), new LinkedHashMap<>());
                    double prevMaxW = existing.containsKey("maxWeight") ? ((Number) existing.get("maxWeight")).doubleValue() : 0.0;
                    int prevMaxR = existing.containsKey("maxReps") ? ((Number) existing.get("maxReps")).intValue() : 0;
                    double prevVol = existing.containsKey("volume") ? ((Number) existing.get("volume")).doubleValue() : 0.0;

                    Map<String, Object> point = new LinkedHashMap<>();
                    point.put("date", w.getDate());
                    point.put("maxWeight", Math.max(prevMaxW, maxWeight));
                    point.put("maxReps", Math.max(prevMaxR, maxReps));
                    point.put("volume", round2(prevVol + vol));
                    byDate.put(w.getDate(), point);
                }
            }
        }

        // Supplement with manual/PR records if no workout set entries existed for those dates
        for (PersonalRecord pr : allPrs) {
            if (!targetKey.equals(pr.getExerciseKey())) continue;
            if (!isInWindow(pr.getDate(), window)) continue;
            if ("max_weight".equals(pr.getMetricType()) && pr.getDate() != null) {
                Map<String, Object> existing = byDate.get(pr.getDate());
                if (existing == null) {
                    Map<String, Object> point = new LinkedHashMap<>();
                    point.put("date", pr.getDate());
                    point.put("maxWeight", pr.getValue() != null ? pr.getValue() : 0.0);
                    point.put("maxReps", 0);
                    point.put("volume", 0.0);
                    byDate.put(pr.getDate(), point);
                }
            }
        }

        return new ArrayList<>(byDate.values());
    }

    private Map<String, Object> buildHonestGoalProgress(
            UserAccount user,
            Goal goal,
            Double currentWeight,
            List<WeightLog> allWeights,
            List<BodyMeasurement> allMeasurements,
            List<Workout> allWorkouts
    ) {
        String goalType = goal != null && goal.getGoalType() != null ? goal.getGoalType() : "maintenance";
        Double targetWeight = user != null ? user.getTargetWeight() : null;
        int weeklyWorkoutGoal = goal != null && goal.getWeeklyWorkouts() != null ? goal.getWeeklyWorkouts() : 3;

        Double startWeight = null;
        TreeMap<String, Double> allWeightByDate = new TreeMap<>();
        for (WeightLog wl : allWeights) {
            if (wl.getDate() != null && wl.getWeight() != null) allWeightByDate.put(wl.getDate(), wl.getWeight());
        }
        for (BodyMeasurement bm : allMeasurements) {
            if (bm.getDate() != null && bm.getWeightKg() != null) allWeightByDate.put(bm.getDate(), bm.getWeightKg());
        }
        if (!allWeightByDate.isEmpty()) {
            startWeight = round2(allWeightByDate.firstEntry().getValue());
        }

        Double remainingKg = null;
        Double progressPercent = null;
        String statusNote;

        if (targetWeight != null && currentWeight != null) {
            remainingKg = round2(Math.abs(targetWeight - currentWeight));
            if (startWeight != null && Math.abs(targetWeight - startWeight) >= 0.1) {
                double totalSpan = targetWeight - startWeight;
                double completedSpan = currentWeight - startWeight;
                double rawPct = (completedSpan / totalSpan) * 100.0;
                progressPercent = Math.max(0.0, Math.min(100.0, round2(rawPct)));
                statusNote = "Calculated from your earliest recorded weight (" + startWeight
                        + " kg) toward target (" + targetWeight + " kg). Actual outcomes depend on sustained adherence.";
            } else {
                statusNote = "Current weight is already within 0.1 kg of your target or lacks an earlier baseline.";
            }
        } else {
            statusNote = "Set a target weight on your Profile and log at least 2 weight entries to measure weight-goal progress.";
        }

        String sevenDaysAgo = LocalDate.now().minusDays(6).toString();
        long workoutsLast7Days = allWorkouts.stream()
                .filter(w -> w.getDate() != null && w.getDate().compareTo(sevenDaysAgo) >= 0)
                .count();

        Map<String, Object> gp = new LinkedHashMap<>();
        gp.put("goalType", goalType);
        gp.put("startWeight", startWeight);
        gp.put("currentWeight", currentWeight);
        gp.put("targetWeight", targetWeight);
        gp.put("remainingKg", remainingKg);
        gp.put("progressPercent", progressPercent);
        gp.put("weeklyWorkoutTarget", weeklyWorkoutGoal);
        gp.put("workoutsLast7Days", workoutsLast7Days);
        gp.put("statusNote", statusNote);
        return gp;
    }

    private List<String> buildRealSummaries(
            DateWindow window,
            int workoutCount,
            int totalDurationMin,
            double totalVolume,
            Double weightDelta,
            int prsInRange,
            int caloriesConsumed,
            int caloriesBurned
    ) {
        List<String> list = new ArrayList<>();
        String label = window.start + " to " + window.end;

        if (workoutCount == 0 && caloriesConsumed == 0 && weightDelta == null && prsInRange == 0) {
            list.add("No tracked activity found between " + label + ". Log workouts, meals, or measurements to populate real insights.");
            return list;
        }

        list.add("Between " + label + ", you completed " + workoutCount + " workout session(s) totaling "
                + totalDurationMin + " minutes"
                + (totalVolume > 0 ? " and " + totalVolume + " kg of weighted training volume." : "."));

        if (weightDelta != null) {
            String dir = weightDelta > 0 ? ("+" + weightDelta) : String.valueOf(weightDelta);
            list.add("Recorded body weight changed by " + dir + " kg across logged entries in this period.");
        } else {
            list.add("Log weight on at least 2 different dates in this range to measure weight change.");
        }

        if (prsInRange > 0) {
            list.add("You set or matched " + prsInRange + " personal record(s) in this period.");
        }

        if (caloriesConsumed > 0 || caloriesBurned > 0) {
            list.add("Nutrition & output: " + caloriesConsumed + " kcal logged consumed vs. "
                    + caloriesBurned + " kcal logged burned.");
        }

        return list;
    }

    private Double resolveLatestWeight(
            List<WeightLog> allWeights,
            List<BodyMeasurement> allMeasurements,
            UserAccount user
    ) {
        String bestDate = "";
        Double bestWeight = null;
        for (WeightLog wl : allWeights) {
            if (wl.getDate() != null && wl.getWeight() != null && wl.getDate().compareTo(bestDate) >= 0) {
                bestDate = wl.getDate();
                bestWeight = wl.getWeight();
            }
        }
        for (BodyMeasurement bm : allMeasurements) {
            if (bm.getDate() != null && bm.getWeightKg() != null && bm.getDate().compareTo(bestDate) >= 0) {
                bestDate = bm.getDate();
                bestWeight = bm.getWeightKg();
            }
        }
        if (bestWeight != null) return round2(bestWeight);
        return (user != null && user.getCurrentWeight() != null) ? round2(user.getCurrentWeight()) : null;
    }

    private String toIsoWeekLabel(String isoDate) {
        try {
            LocalDate d = LocalDate.parse(isoDate);
            int week = d.get(WeekFields.ISO.weekOfWeekBasedYear());
            int year = d.get(WeekFields.ISO.weekBasedYear());
            return year + "-W" + String.format("%02d", week);
        } catch (Exception ex) {
            return isoDate;
        }
    }

    private DateWindow resolveWindow(String range, String startDate, String endDate) {
        LocalDate today = LocalDate.now();
        if ("custom".equalsIgnoreCase(range)) {
            if (startDate == null || startDate.isBlank() || endDate == null || endDate.isBlank()) {
                throw new BadRequestException("Custom range requires both startDate and endDate");
            }
            try {
                LocalDate s = LocalDate.parse(startDate.trim());
                LocalDate e = LocalDate.parse(endDate.trim());
                if (s.isAfter(e)) {
                    throw new BadRequestException("startDate cannot be after endDate");
                }
                return new DateWindow(s.toString(), e.toString());
            } catch (DateTimeParseException ex) {
                throw new BadRequestException("Invalid date format (expected YYYY-MM-DD)");
            }
        }
        LocalDate start = switch (range.toLowerCase()) {
            case "weekly", "7d" -> today.minusDays(6);
            case "3m", "90d" -> today.minusMonths(3);
            case "6m" -> today.minusMonths(6);
            case "yearly", "1y" -> today.minusYears(1);
            default -> today.minusDays(29); // monthly
        };
        return new DateWindow(start.toString(), today.toString());
    }

    private <T> List<T> filterByWindow(List<T> list, java.util.function.Function<T, String> getter, DateWindow w) {
        return list.stream().filter(item -> isInWindow(getter.apply(item), w)).toList();
    }

    private boolean isInWindow(String date, DateWindow w) {
        return date != null && !date.isBlank() && date.compareTo(w.start) >= 0 && date.compareTo(w.end) <= 0;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private record DateWindow(String start, String end) {}
}
