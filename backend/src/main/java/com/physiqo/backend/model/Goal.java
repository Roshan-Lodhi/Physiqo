package com.physiqo.backend.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "goals")
public class Goal {

    @Id
    private String id;

    @Indexed(unique = true)
    private String userId;

    @JsonAlias("goal_type")
    private String goalType = "maintenance";

    @JsonAlias("target_calories")
    private Integer targetCalories;

    @JsonAlias("target_protein")
    private Integer targetProtein;

    @JsonAlias("target_carbs")
    private Integer targetCarbs;

    @JsonAlias("target_fats")
    private Integer targetFats;

    @JsonAlias("weekly_workouts")
    private Integer weeklyWorkouts = 3;

    private Instant updatedAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getGoalType() { return goalType; }
    public void setGoalType(String goalType) { this.goalType = goalType; }

    public Integer getTargetCalories() { return targetCalories; }
    public void setTargetCalories(Integer targetCalories) { this.targetCalories = targetCalories; }

    public Integer getTargetProtein() { return targetProtein; }
    public void setTargetProtein(Integer targetProtein) { this.targetProtein = targetProtein; }

    public Integer getTargetCarbs() { return targetCarbs; }
    public void setTargetCarbs(Integer targetCarbs) { this.targetCarbs = targetCarbs; }

    public Integer getTargetFats() { return targetFats; }
    public void setTargetFats(Integer targetFats) { this.targetFats = targetFats; }

    public Integer getWeeklyWorkouts() { return weeklyWorkouts; }
    public void setWeeklyWorkouts(Integer weeklyWorkouts) { this.weeklyWorkouts = weeklyWorkouts; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
