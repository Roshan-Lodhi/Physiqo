package com.physiqo.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "workout_likes")
public class WorkoutLike {

    @Id
    private String id;

    @Indexed
    private String userId;

    @Indexed
    private String sharedWorkoutId;

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getSharedWorkoutId() { return sharedWorkoutId; }
    public void setSharedWorkoutId(String sharedWorkoutId) { this.sharedWorkoutId = sharedWorkoutId; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
