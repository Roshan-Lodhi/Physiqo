package com.physiqo.backend.controller;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.SharedWorkout;
import com.physiqo.backend.model.UserAccount;
import com.physiqo.backend.model.UserFollow;
import com.physiqo.backend.model.Workout;
import com.physiqo.backend.model.WorkoutLike;
import com.physiqo.backend.repository.SharedWorkoutRepository;
import com.physiqo.backend.repository.UserAccountRepository;
import com.physiqo.backend.repository.UserFollowRepository;
import com.physiqo.backend.repository.WorkoutLikeRepository;
import com.physiqo.backend.repository.WorkoutRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/social")
public class SocialController {

    private final SharedWorkoutRepository sharedWorkoutRepository;
    private final WorkoutLikeRepository workoutLikeRepository;
    private final UserFollowRepository userFollowRepository;
    private final UserAccountRepository userRepository;
    private final WorkoutRepository workoutRepository;

    public SocialController(
            SharedWorkoutRepository sharedWorkoutRepository,
            WorkoutLikeRepository workoutLikeRepository,
            UserFollowRepository userFollowRepository,
            UserAccountRepository userRepository,
            WorkoutRepository workoutRepository
    ) {
        this.sharedWorkoutRepository = sharedWorkoutRepository;
        this.workoutLikeRepository = workoutLikeRepository;
        this.userFollowRepository = userFollowRepository;
        this.userRepository = userRepository;
        this.workoutRepository = workoutRepository;
    }

    public static class ShareRequest {
        @JsonAlias("workout_id")
        private String workoutId;
        private String caption;

        public String getWorkoutId() { return workoutId; }
        public void setWorkoutId(String workoutId) { this.workoutId = workoutId; }
        public String getCaption() { return caption; }
        public void setCaption(String caption) { this.caption = caption; }
    }

    @GetMapping("/feed")
    public List<Map<String, Object>> getFeed() {
        String currentUserId = SecurityUtils.getCurrentUserId();
        List<SharedWorkout> sharedList = sharedWorkoutRepository.findAllByOrderByCreatedAtDesc();

        Set<String> likedIds = workoutLikeRepository.findByUserId(currentUserId).stream()
                .map(WorkoutLike::getSharedWorkoutId)
                .collect(Collectors.toSet());

        Map<String, UserAccount> userMap = userRepository.findAll().stream()
                .collect(Collectors.toMap(UserAccount::getId, u -> u, (a, b) -> a));

        Map<String, Workout> workoutMap = workoutRepository.findAll().stream()
                .collect(Collectors.toMap(Workout::getId, w -> w, (a, b) -> a));

        return sharedList.stream().map(item -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", item.getId());
            row.put("user_id", item.getUserId());
            row.put("caption", item.getCaption());
            row.put("likes_count", item.getLikesCount());
            row.put("created_at", item.getCreatedAt());
            row.put("has_liked", likedIds.contains(item.getId()));

            UserAccount owner = userMap.get(item.getUserId());
            if (owner != null) {
                Map<String, Object> profile = new LinkedHashMap<>();
                profile.put("first_name", owner.getFirstName());
                profile.put("last_name", owner.getLastName());
                profile.put("avatar_url", owner.getProfileImageUrl());
                row.put("profiles", profile);
            }

            Workout workout = workoutMap.get(item.getWorkoutId());
            if (workout != null) {
                Map<String, Object> wMap = new LinkedHashMap<>();
                wMap.put("workout_name", workout.getName());
                wMap.put("workout_type", workout.getWorkoutType());
                wMap.put("duration", workout.getDuration());
                wMap.put("calories_burned", workout.getCaloriesBurned());
                wMap.put("difficulty", workout.getDifficulty());
                row.put("workouts", wMap);
            }
            return row;
        }).toList();
    }

    @GetMapping("/users")
    public List<Map<String, Object>> getUsers() {
        String currentUserId = SecurityUtils.getCurrentUserId();
        Set<String> followingIds = userFollowRepository.findByFollowerId(currentUserId).stream()
                .map(UserFollow::getFollowingId)
                .collect(Collectors.toSet());

        return userRepository.findAll().stream()
                .filter(u -> !u.getId().equals(currentUserId))
                .map(u -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", u.getId());
                    m.put("first_name", u.getFirstName());
                    m.put("last_name", u.getLastName());
                    m.put("avatar_url", u.getProfileImageUrl());
                    m.put("current_weight", u.getCurrentWeight());
                    m.put("target_weight", u.getTargetWeight());
                    m.put("is_following", followingIds.contains(u.getId()));
                    return m;
                }).toList();
    }

    @GetMapping("/leaderboard")
    public List<Map<String, Object>> getLeaderboard() {
        Map<String, UserAccount> userMap = userRepository.findAll().stream()
                .collect(Collectors.toMap(UserAccount::getId, u -> u, (a, b) -> a));

        Map<String, int[]> totals = new HashMap<>();
        for (Workout w : workoutRepository.findAll()) {
            if (w.getUserId() == null) continue;
            int[] agg = totals.computeIfAbsent(w.getUserId(), k -> new int[2]);
            agg[0] += 1;
            agg[1] += w.getCaloriesBurned() != null ? w.getCaloriesBurned() : 0;
        }

        return totals.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue()[1], a.getValue()[1]))
                .map(entry -> {
                    UserAccount u = userMap.get(entry.getKey());
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("user_id", entry.getKey());
                    row.put("first_name", u != null && u.getFirstName() != null ? u.getFirstName() : "Gym");
                    row.put("last_name", u != null && u.getLastName() != null ? u.getLastName() : "Partner");
                    row.put("avatar_url", u != null ? u.getProfileImageUrl() : null);
                    row.put("total_workouts", entry.getValue()[0]);
                    row.put("total_calories", entry.getValue()[1]);
                    return row;
                }).toList();
    }

    @PostMapping("/share")
    public ResponseEntity<SharedWorkout> shareWorkout(@RequestBody ShareRequest request) {
        if (request.getWorkoutId() == null || request.getWorkoutId().isBlank()) {
            throw new BadRequestException("workoutId is required");
        }
        String currentUserId = SecurityUtils.getCurrentUserId();
        workoutRepository.findByIdAndUserId(request.getWorkoutId(), currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout not found"));

        SharedWorkout shared = new SharedWorkout();
        shared.setUserId(currentUserId);
        shared.setWorkoutId(request.getWorkoutId());
        shared.setCaption(request.getCaption() != null ? request.getCaption() : "");
        shared.setLikesCount(0);
        shared.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(sharedWorkoutRepository.save(shared));
    }

    @PostMapping("/like/{id}")
    public Map<String, Object> toggleLike(@PathVariable String id) {
        String currentUserId = SecurityUtils.getCurrentUserId();
        SharedWorkout shared = sharedWorkoutRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Shared workout not found"));

        Optional<WorkoutLike> existingLike = workoutLikeRepository.findByUserIdAndSharedWorkoutId(currentUserId, id);
        boolean liked;
        if (existingLike.isPresent()) {
            workoutLikeRepository.delete(existingLike.get());
            shared.setLikesCount(Math.max(0, shared.getLikesCount() - 1));
            liked = false;
        } else {
            WorkoutLike like = new WorkoutLike();
            like.setUserId(currentUserId);
            like.setSharedWorkoutId(id);
            workoutLikeRepository.save(like);
            shared.setLikesCount(shared.getLikesCount() + 1);
            liked = true;
        }
        sharedWorkoutRepository.save(shared);

        return Map.of("liked", liked, "likesCount", shared.getLikesCount());
    }

    @PostMapping("/follow/{id}")
    public ResponseEntity<Map<String, Object>> followUser(@PathVariable String id) {
        String currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId.equals(id)) {
            throw new BadRequestException("You cannot follow yourself");
        }
        if (!userRepository.existsById(id)) {
            throw new ResourceNotFoundException("User not found");
        }
        if (userFollowRepository.findByFollowerIdAndFollowingId(currentUserId, id).isEmpty()) {
            UserFollow follow = new UserFollow();
            follow.setFollowerId(currentUserId);
            follow.setFollowingId(id);
            userFollowRepository.save(follow);
        }
        return ResponseEntity.ok(Map.of("following", true));
    }

    @DeleteMapping("/follow/{id}")
    public ResponseEntity<Map<String, Object>> unfollowUser(@PathVariable String id) {
        String currentUserId = SecurityUtils.getCurrentUserId();
        userFollowRepository.findByFollowerIdAndFollowingId(currentUserId, id)
                .ifPresent(userFollowRepository::delete);
        return ResponseEntity.ok(Map.of("following", false));
    }
}
