package com.physiqo.backend.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Document(collection = "workout_plans")
public class WorkoutPlan {

    @Id
    private String id;

    @Indexed
    private String userId;

    @JsonAlias("plan_name")
    private String planName;

    @JsonAlias("week_plan")
    private List<Map<String, Object>> weekPlan = List.of();

    @JsonAlias("goal_type")
    private String goalType;

    @JsonAlias("fitness_level")
    private String fitnessLevel;

    @JsonAlias("is_active")
    private Boolean isActive = true;

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getPlanName() { return planName; }
    public void setPlanName(String planName) { this.planName = planName; }

    public List<Map<String, Object>> getWeekPlan() { return weekPlan; }
    public void setWeekPlan(List<Map<String, Object>> weekPlan) { this.weekPlan = weekPlan; }

    public String getGoalType() { return goalType; }
    public void setGoalType(String goalType) { this.goalType = goalType; }

    public String getFitnessLevel() { return fitnessLevel; }
    public void setFitnessLevel(String fitnessLevel) { this.fitnessLevel = fitnessLevel; }

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
