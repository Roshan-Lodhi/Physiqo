package com.physiqo.backend.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Document(collection = "meal_plans")
public class MealPlan {

    @Id
    private String id;

    @Indexed
    private String userId;

    @JsonAlias("plan_name")
    private String planName;

    @JsonAlias("days_plan")
    private List<Map<String, Object>> daysPlan = List.of();

    @JsonAlias("grocery_list")
    private Map<String, Object> groceryList = Map.of();

    @JsonAlias("dietary_preferences")
    private Map<String, Object> dietaryPreferences = Map.of();

    @JsonAlias("target_calories")
    private Integer targetCalories;

    @JsonAlias("target_protein")
    private Integer targetProtein;

    @JsonAlias("target_carbs")
    private Integer targetCarbs;

    @JsonAlias("target_fats")
    private Integer targetFats;

    @JsonAlias("is_active")
    private Boolean isActive = true;

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getPlanName() { return planName; }
    public void setPlanName(String planName) { this.planName = planName; }

    public List<Map<String, Object>> getDaysPlan() { return daysPlan; }
    public void setDaysPlan(List<Map<String, Object>> daysPlan) { this.daysPlan = daysPlan; }

    public Map<String, Object> getGroceryList() { return groceryList; }
    public void setGroceryList(Map<String, Object> groceryList) { this.groceryList = groceryList; }

    public Map<String, Object> getDietaryPreferences() { return dietaryPreferences; }
    public void setDietaryPreferences(Map<String, Object> dietaryPreferences) { this.dietaryPreferences = dietaryPreferences; }

    public Integer getTargetCalories() { return targetCalories; }
    public void setTargetCalories(Integer targetCalories) { this.targetCalories = targetCalories; }

    public Integer getTargetProtein() { return targetProtein; }
    public void setTargetProtein(Integer targetProtein) { this.targetProtein = targetProtein; }

    public Integer getTargetCarbs() { return targetCarbs; }
    public void setTargetCarbs(Integer targetCarbs) { this.targetCarbs = targetCarbs; }

    public Integer getTargetFats() { return targetFats; }
    public void setTargetFats(Integer targetFats) { this.targetFats = targetFats; }

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
