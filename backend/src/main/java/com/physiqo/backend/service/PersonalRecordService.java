package com.physiqo.backend.service;

import com.physiqo.backend.model.PersonalRecord;
import com.physiqo.backend.model.Workout;
import com.physiqo.backend.repository.PersonalRecordRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;

@Service
public class PersonalRecordService {

    private final PersonalRecordRepository prRepository;

    public PersonalRecordService(PersonalRecordRepository prRepository) {
        this.prRepository = prRepository;
    }

    /** Computes workout strength volume (weight * reps) only for weighted strength exercises. */
    public double computeWorkoutVolume(Workout workout) {
        if (workout == null || workout.getExercises() == null) return 0.0;
        double total = 0.0;
        for (Workout.ExerciseEntry ex : workout.getExercises()) {
            if (!isStrengthExercise(workout, ex) || ex.getSets() == null) continue;
            for (Workout.SetEntry s : ex.getSets()) {
                if (Boolean.FALSE.equals(s.getCompleted())) continue;
                double w = s.getWeight() != null ? s.getWeight() : 0.0;
                int r = s.getReps() != null ? s.getReps() : 0;
                if (w > 0 && r > 0) {
                    total += w * r;
                }
            }
        }
        return Math.round(total * 100.0) / 100.0;
    }

    /** Idempotently syncs PRs for a created/updated workout without creating duplicates. */
    public List<PersonalRecord> syncPrsForWorkout(Workout workout) {
        if (workout == null || workout.getId() == null || workout.getUserId() == null) {
            return List.of();
        }
        String userId = workout.getUserId();
        String workoutId = workout.getId();
        String date = workout.getDate();

        Map<String, CandidateMetric> candidates = new LinkedHashMap<>();

        if (workout.getExercises() != null && !workout.getExercises().isEmpty()) {
            for (Workout.ExerciseEntry ex : workout.getExercises()) {
                if (ex.getName() == null || ex.getName().isBlank()) continue;
                String exName = ex.getName().trim();
                String exKey = normalizeKey(exName);
                boolean strength = isStrengthExercise(workout, ex);

                if (ex.getSets() != null && !ex.getSets().isEmpty()) {
                    double maxWeight = 0.0;
                    int maxReps = 0;
                    int completedSets = 0;
                    double volume = 0.0;

                    for (Workout.SetEntry s : ex.getSets()) {
                        if (Boolean.FALSE.equals(s.getCompleted())) continue;
                        completedSets++;
                        double w = s.getWeight() != null ? s.getWeight() : 0.0;
                        int r = s.getReps() != null ? s.getReps() : 0;
                        if (w > maxWeight) maxWeight = w;
                        if (r > maxReps) maxReps = r;
                        if (strength && w > 0 && r > 0) {
                            volume += w * r;
                        }
                    }

                    if (strength && maxWeight > 0) {
                        addBestCandidate(candidates, exKey, "max_weight", exName, maxWeight, "kg");
                    }
                    if (maxReps > 0) {
                        addBestCandidate(candidates, exKey, "max_reps", exName, maxReps, "reps");
                    }
                    if (completedSets > 0) {
                        addBestCandidate(candidates, exKey, "max_sets", exName, completedSets, "sets");
                    }
                    if (strength && volume > 0) {
                        addBestCandidate(candidates, exKey, "max_volume", exName,
                                Math.round(volume * 100.0) / 100.0, "kg_vol");
                    }
                }

                if (ex.getDurationSeconds() != null && ex.getDurationSeconds() > 0) {
                    addBestCandidate(candidates, exKey, "best_duration", exName, ex.getDurationSeconds(), "sec");
                    if ("cardio".equalsIgnoreCase(ex.getCategory()) || "cardio".equalsIgnoreCase(workout.getWorkoutType())) {
                        addBestCandidate(candidates, exKey, "best_cardio_time", exName, ex.getDurationSeconds(), "sec");
                    }
                }
                if (ex.getDistanceKm() != null && ex.getDistanceKm() > 0) {
                    addBestCandidate(candidates, exKey, "best_cardio_distance", exName, ex.getDistanceKm(), "km");
                }
            }
        }

        // Session-level cardio / timed fallback when distance or durationSeconds is supplied on workout
        if (workout.getName() != null && !workout.getName().isBlank()) {
            String exName = workout.getName().trim();
            String exKey = normalizeKey(exName);
            int sessDurSec = workout.getDurationSeconds() != null && workout.getDurationSeconds() > 0
                    ? workout.getDurationSeconds()
                    : (workout.getDuration() != null && workout.getDuration() > 0 ? workout.getDuration() * 60 : 0);
            if ("cardio".equalsIgnoreCase(workout.getWorkoutType())) {
                if (sessDurSec > 0) {
                    addBestCandidate(candidates, exKey, "best_cardio_time", exName, sessDurSec, "sec");
                    addBestCandidate(candidates, exKey, "best_duration", exName, sessDurSec, "sec");
                }
                if (workout.getDistanceKm() != null && workout.getDistanceKm() > 0) {
                    addBestCandidate(candidates, exKey, "best_cardio_distance", exName, workout.getDistanceKm(), "km");
                }
            }
        }

        // Remove stale auto PRs for this workout if no longer present in edited workout
        List<PersonalRecord> existingAll = prRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);
        Set<String> activeDedupKeys = new HashSet<>();
        List<PersonalRecord> savedNewOrUpdated = new ArrayList<>();

        for (CandidateMetric cm : candidates.values()) {
            String dedupKey = buildDedupKey(userId, cm.exerciseKey, cm.metricType, workoutId);
            double priorBest = existingAll.stream()
                    .filter(pr -> cm.exerciseKey.equals(pr.getExerciseKey())
                            && cm.metricType.equals(pr.getMetricType())
                            && !workoutId.equals(pr.getWorkoutId()))
                    .mapToDouble(pr -> pr.getValue() != null ? pr.getValue() : 0.0)
                    .max()
                    .orElse(0.0);

            if (cm.value > priorBest) {
                activeDedupKeys.add(dedupKey);
                PersonalRecord record = prRepository.findByDedupKey(dedupKey).orElseGet(PersonalRecord::new);
                boolean isNew = record.getId() == null;
                record.setUserId(userId);
                record.setExercise(cm.exerciseName);
                record.setExerciseKey(cm.exerciseKey);
                record.setMetricType(cm.metricType);
                record.setValue(cm.value);
                record.setUnit(cm.unit);
                record.setDate(date);
                record.setWorkoutId(workoutId);
                record.setSource("auto_workout");
                record.setDedupKey(dedupKey);
                if (isNew) record.setCreatedAt(Instant.now());
                record.setUpdatedAt(Instant.now());
                savedNewOrUpdated.add(prRepository.save(record));
            }
        }

        for (PersonalRecord old : existingAll) {
            if (workoutId.equals(old.getWorkoutId())
                    && "auto_workout".equals(old.getSource())
                    && !activeDedupKeys.contains(old.getDedupKey())) {
                prRepository.delete(old);
            }
        }

        return savedNewOrUpdated;
    }

    public void deletePrsForWorkout(String userId, String workoutId) {
        if (userId != null && workoutId != null) {
            prRepository.deleteByUserIdAndWorkoutId(userId, workoutId);
        }
    }

    public Map<String, Object> buildPrDashboard(String userId) {
        List<PersonalRecord> records = prRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);

        Map<String, PersonalRecord> bestByExerciseMetric = new LinkedHashMap<>();
        Set<String> exercises = new LinkedHashSet<>();
        PersonalRecord topWeight = null;
        PersonalRecord topRep = null;
        PersonalRecord topVolume = null;

        for (PersonalRecord pr : records) {
            exercises.add(pr.getExercise());
            String key = pr.getExerciseKey() + "|" + pr.getMetricType();
            PersonalRecord existingBest = bestByExerciseMetric.get(key);
            if (existingBest == null || val(pr) > val(existingBest)) {
                bestByExerciseMetric.put(key, pr);
            }
            if ("max_weight".equals(pr.getMetricType()) && (topWeight == null || val(pr) > val(topWeight))) {
                topWeight = pr;
            }
            if ("max_reps".equals(pr.getMetricType()) && (topRep == null || val(pr) > val(topRep))) {
                topRep = pr;
            }
            if ("max_volume".equals(pr.getMetricType()) && (topVolume == null || val(pr) > val(topVolume))) {
                topVolume = pr;
            }
        }

        List<Map<String, Object>> badges = new ArrayList<>();
        badges.add(badge("first_pr", "First PR", "Log your first personal record",
                !records.isEmpty(), records.isEmpty() ? null : records.get(records.size() - 1).getDate()));
        badges.add(badge("new_weight_record", "New Weight Record", "Set a heavy max-weight lift milestone",
                topWeight != null, topWeight != null ? topWeight.getDate() : null));
        badges.add(badge("new_rep_record", "New Rep Record", "Push past your previous repetition record",
                topRep != null, topRep != null ? topRep.getDate() : null));
        boolean strengthMilestoneUnlocked = records.size() >= 3 || (topVolume != null && val(topVolume) >= 500);
        badges.add(badge("strength_milestone", "Strength Milestone", "Hit 3+ PRs or 500+ kg single-exercise volume",
                strengthMilestoneUnlocked, topVolume != null ? topVolume.getDate() : null));

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalPrs", records.size());
        summary.put("trackedExercises", exercises.size());
        summary.put("latestPr", records.isEmpty() ? null : records.get(0));
        summary.put("topWeightPr", topWeight);
        summary.put("topVolumePr", topVolume);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("records", records);
        res.put("exerciseBests", new ArrayList<>(bestByExerciseMetric.values()));
        res.put("exercises", new ArrayList<>(exercises));
        res.put("badges", badges);
        res.put("summary", summary);
        return res;
    }

    public static String normalizeKey(String name) {
        return name == null ? "" : name.trim().toLowerCase().replaceAll("\\s+", " ");
    }

    public static String buildDedupKey(String userId, String exKey, String metricType, String sourceId) {
        return userId + ":" + exKey + ":" + metricType + ":" + sourceId;
    }

    private boolean isStrengthExercise(Workout workout, Workout.ExerciseEntry ex) {
        String cat = ex.getCategory();
        if (cat != null && !cat.isBlank()) {
            return !"cardio".equalsIgnoreCase(cat) && !"flexibility".equalsIgnoreCase(cat);
        }
        String wt = workout.getWorkoutType();
        return wt == null || (!"cardio".equalsIgnoreCase(wt) && !"flexibility".equalsIgnoreCase(wt));
    }

    private void addBestCandidate(
            Map<String, CandidateMetric> map,
            String exKey,
            String metricType,
            String exName,
            double value,
            String unit
    ) {
        String key = exKey + ":" + metricType;
        CandidateMetric existing = map.get(key);
        if (existing == null || value > existing.value) {
            map.put(key, new CandidateMetric(exKey, metricType, exName, value, unit));
        }
    }

    private Map<String, Object> badge(String id, String title, String description, boolean unlocked, String unlockedDate) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("title", title);
        m.put("description", description);
        m.put("unlocked", unlocked);
        m.put("unlockedDate", unlockedDate);
        return m;
    }

    private double val(PersonalRecord pr) {
        return pr.getValue() != null ? pr.getValue() : 0.0;
    }

    private record CandidateMetric(String exerciseKey, String metricType, String exerciseName, double value, String unit) {}
}
