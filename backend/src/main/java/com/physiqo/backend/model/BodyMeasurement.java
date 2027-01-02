package com.physiqo.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/** Stores canonical metric body measurements scoped to a single user. */
@Document(collection = "body_measurements")
public class BodyMeasurement {

    @Id
    private String id;

    @Indexed
    private String userId;

    private String date;
    private Double heightCm;
    private Double weightKg;
    private Double chestCm;
    private Double waistCm;
    private Double abdomenCm;
    private Double hipsCm;
    private Double leftArmCm;
    private Double rightArmCm;
    private Double forearmCm;
    private Double thighCm;
    private Double calfCm;
    private Double neckCm;
    private String notes;
    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public Double getHeightCm() { return heightCm; }
    public void setHeightCm(Double heightCm) { this.heightCm = heightCm; }

    public Double getWeightKg() { return weightKg; }
    public void setWeightKg(Double weightKg) { this.weightKg = weightKg; }

    public Double getChestCm() { return chestCm; }
    public void setChestCm(Double chestCm) { this.chestCm = chestCm; }

    public Double getWaistCm() { return waistCm; }
    public void setWaistCm(Double waistCm) { this.waistCm = waistCm; }

    public Double getAbdomenCm() { return abdomenCm; }
    public void setAbdomenCm(Double abdomenCm) { this.abdomenCm = abdomenCm; }

    public Double getHipsCm() { return hipsCm; }
    public void setHipsCm(Double hipsCm) { this.hipsCm = hipsCm; }

    public Double getLeftArmCm() { return leftArmCm; }
    public void setLeftArmCm(Double leftArmCm) { this.leftArmCm = leftArmCm; }

    public Double getRightArmCm() { return rightArmCm; }
    public void setRightArmCm(Double rightArmCm) { this.rightArmCm = rightArmCm; }

    public Double getForearmCm() { return forearmCm; }
    public void setForearmCm(Double forearmCm) { this.forearmCm = forearmCm; }

    public Double getThighCm() { return thighCm; }
    public void setThighCm(Double thighCm) { this.thighCm = thighCm; }

    public Double getCalfCm() { return calfCm; }
    public void setCalfCm(Double calfCm) { this.calfCm = calfCm; }

    public Double getNeckCm() { return neckCm; }
    public void setNeckCm(Double neckCm) { this.neckCm = neckCm; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
