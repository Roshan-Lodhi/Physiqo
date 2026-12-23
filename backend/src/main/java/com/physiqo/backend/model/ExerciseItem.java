package com.physiqo.backend.model;

import com.fasterxml.jackson.annotation.JsonAlias;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.List;

@Document(collection = "exercise_library")
public class ExerciseItem {

    @Id
    private String id;

    @Indexed(unique = true)
    private String name;

    private String category;

    @JsonAlias("muscle_group")
    private String muscleGroup;

    private String difficulty;
    private String description;
    private List<String> instructions;

    @JsonAlias("video_url")
    private String videoUrl;

    @JsonAlias("image_url")
    private String imageUrl;

    private List<String> equipment;

    public ExerciseItem() {
    }

    public ExerciseItem(String name, String category, String muscleGroup, String difficulty,
                        String description, List<String> instructions, List<String> equipment) {
        this.name = name;
        this.category = category;
        this.muscleGroup = muscleGroup;
        this.difficulty = difficulty;
        this.description = description;
        this.instructions = instructions;
        this.equipment = equipment;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getMuscleGroup() { return muscleGroup; }
    public void setMuscleGroup(String muscleGroup) { this.muscleGroup = muscleGroup; }

    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public List<String> getInstructions() { return instructions; }
    public void setInstructions(List<String> instructions) { this.instructions = instructions; }

    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public List<String> getEquipment() { return equipment; }
    public void setEquipment(List<String> equipment) { this.equipment = equipment; }
}
