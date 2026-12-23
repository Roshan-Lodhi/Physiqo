package com.physiqo.backend.config;

import com.physiqo.backend.model.ExerciseItem;
import com.physiqo.backend.repository.ExerciseItemRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ExerciseDataInitializer implements CommandLineRunner {

    private final ExerciseItemRepository exerciseRepository;

    public ExerciseDataInitializer(ExerciseItemRepository exerciseRepository) {
        this.exerciseRepository = exerciseRepository;
    }

    @Override
    public void run(String... args) {
        try {
            if (exerciseRepository.count() > 0) {
                return;
            }
            List<ExerciseItem> defaults = List.of(
                    new ExerciseItem("Push-ups", "strength", "chest", "beginner",
                            "Classic bodyweight chest exercise",
                            List.of("Start in plank position", "Lower your body until chest nearly touches floor", "Push back up to starting position"),
                            List.of("none")),
                    new ExerciseItem("Pull-ups", "strength", "back", "intermediate",
                            "Upper body pulling exercise",
                            List.of("Hang from bar with overhand grip", "Pull yourself up until chin is over bar", "Lower with control"),
                            List.of("pull-up bar")),
                    new ExerciseItem("Squats", "strength", "legs", "beginner",
                            "Fundamental lower body exercise",
                            List.of("Stand with feet shoulder-width apart", "Lower your hips back and down", "Keep chest up and knees tracking over toes", "Stand back up"),
                            List.of("none")),
                    new ExerciseItem("Deadlift", "strength", "back", "intermediate",
                            "Compound posterior chain exercise",
                            List.of("Stand with feet hip-width apart", "Hinge at hips to grip bar", "Keep back flat and drive through heels", "Stand up with the weight"),
                            List.of("barbell", "dumbbells")),
                    new ExerciseItem("Plank", "strength", "core", "beginner",
                            "Core stabilization exercise",
                            List.of("Start in forearm plank position", "Keep body in straight line", "Hold position while breathing steadily"),
                            List.of("none")),
                    new ExerciseItem("Lunges", "strength", "legs", "beginner",
                            "Single-leg lower body exercise",
                            List.of("Step forward with one leg", "Lower back knee toward ground", "Push back to starting position", "Alternate legs"),
                            List.of("none", "dumbbells")),
                    new ExerciseItem("Bench Press", "strength", "chest", "intermediate",
                            "Classic chest pressing exercise",
                            List.of("Lie on bench with feet flat on floor", "Grip bar slightly wider than shoulders", "Lower bar to chest with control", "Press bar back up"),
                            List.of("barbell", "bench")),
                    new ExerciseItem("Shoulder Press", "strength", "shoulders", "intermediate",
                            "Overhead pressing exercise",
                            List.of("Hold weights at shoulder height", "Press weights overhead", "Lower with control"),
                            List.of("dumbbells", "barbell")),
                    new ExerciseItem("Bicep Curls", "strength", "biceps", "beginner",
                            "Arm isolation exercise",
                            List.of("Stand with dumbbells at sides", "Curl weights toward shoulders", "Lower with control"),
                            List.of("dumbbells")),
                    new ExerciseItem("Tricep Dips", "strength", "triceps", "beginner",
                            "Bodyweight arm exercise",
                            List.of("Place hands on bench behind you", "Lower body by bending elbows", "Push back up to start"),
                            List.of("bench")),
                    new ExerciseItem("Treadmill Running", "cardio", "full body", "beginner",
                            "Indoor running cardio",
                            List.of("Start at walking pace", "Gradually increase speed", "Maintain good posture"),
                            List.of("treadmill")),
                    new ExerciseItem("Jump Rope", "cardio", "full body", "intermediate",
                            "High-intensity cardio",
                            List.of("Hold rope handles at hip height", "Jump with both feet together", "Keep jumps small and controlled"),
                            List.of("jump rope")),
                    new ExerciseItem("Downward Dog", "flexibility", "full body", "beginner",
                            "Yoga stretch position",
                            List.of("Start on hands and knees", "Lift hips up and back", "Press heels toward floor", "Hold and breathe"),
                            List.of("yoga mat")),
                    new ExerciseItem("Kettlebell Swings", "sports", "full body", "intermediate",
                            "Explosive hip hinge exercise",
                            List.of("Stand with feet wider than shoulders", "Hinge at hips and swing kettlebell between legs", "Drive hips forward to swing weight to shoulder height"),
                            List.of("kettlebell")),
                    new ExerciseItem("Burpees", "other", "full body", "advanced",
                            "Full body HIIT exercise",
                            List.of("Start standing", "Drop to squat and place hands on floor", "Jump feet back to plank", "Do a push-up", "Jump feet forward and jump up"),
                            List.of("none"))
            );
            exerciseRepository.saveAll(defaults);
        } catch (Exception ignored) {
            // Skip auto-seeding if MongoDB is offline during startup/tests
        }
    }
}
