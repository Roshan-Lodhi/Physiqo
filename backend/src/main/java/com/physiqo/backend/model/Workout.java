package com.physiqo.backend.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Transient;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "workouts")
public class Workout {

    public static class SetEntry {
        private Integer setNumber = 1;
        private Double weight = 0.0;
        private Integer reps = 0;
        private Integer restSeconds = 60;
        private Boolean completed = true;
        private String notes;

        public Integer getSetNumber() { return setNumber; }
        public void setSetNumber(Integer setNumber) { this.setNumber = setNumber; }

        public Double getWeight() { return weight; }
        public void setWeight(Double weight) { this.weight = weight; }

        public Integer getReps() { return reps; }
        public void setReps(Integer reps) { this.reps = reps; }

        public Integer getRestSeconds() { return restSeconds; }
        public void setRestSeconds(Integer restSeconds) { this.restSeconds = restSeconds; }

        public Boolean getCompleted() { return completed; }
        public void setCompleted(Boolean completed) { this.completed = completed; }

        public String getNotes() { return notes; }
        public void setNotes(String notes) { this.notes = notes; }
    }

    public static class ExerciseEntry {
        @JsonAlias("exercise")
        private String name;
        private String category = "strength";
        private Double distanceKm;
        private Integer durationSeconds;
        private List<SetEntry> sets = new ArrayList<>();

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }

        public Double getDistanceKm() { return distanceKm; }
        public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }

        public Integer getDurationSeconds() { return durationSeconds; }
        public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }

        public List<SetEntry> getSets() { return sets; }
        public void setSets(List<SetEntry> sets) { this.sets = sets; }
    }

    @Id
    private String id;

    @Indexed
    private String userId;

    private String date;

    @JsonAlias("workout_type")
    private String workoutType;

    @JsonAlias({"workoutName", "workout_name"})
    private String name;

    private Integer duration = 0;

    @JsonAlias("duration_seconds")
    private Integer durationSeconds = 0;

    @JsonAlias("calories_burned")
    private Integer caloriesBurned = 0;

    private String difficulty = "moderate";
    private String notes;

    @JsonAlias("workout_notes")
    private String workoutNotes;

    private Double distanceKm;
    private Double totalVolume = 0.0;
    private List<ExerciseEntry> exercises = new ArrayList<>();

    @Transient
    private List<PersonalRecord> detectedPrs = new ArrayList<>();

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getWorkoutType() { return workoutType; }
    public void setWorkoutType(String workoutType) { this.workoutType = workoutType; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Integer getDuration() { return duration; }
    public void setDuration(Integer duration) { this.duration = duration; }

    public Integer getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }

    public Integer getCaloriesBurned() { return caloriesBurned; }
    public void setCaloriesBurned(Integer caloriesBurned) { this.caloriesBurned = caloriesBurned; }

    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getWorkoutNotes() { return workoutNotes; }
    public void setWorkoutNotes(String workoutNotes) { this.workoutNotes = workoutNotes; }

    public Double getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }

    public Double getTotalVolume() { return totalVolume; }
    public void setTotalVolume(Double totalVolume) { this.totalVolume = totalVolume; }

    public List<ExerciseEntry> getExercises() { return exercises; }
    public void setExercises(List<ExerciseEntry> exercises) { this.exercises = exercises; }

    public List<PersonalRecord> getDetectedPrs() { return detectedPrs; }
    public void setDetectedPrs(List<PersonalRecord> detectedPrs) { this.detectedPrs = detectedPrs; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
