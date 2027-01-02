package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ConflictException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.BodyMeasurement;
import com.physiqo.backend.model.Goal;
import com.physiqo.backend.model.UserAccount;
import com.physiqo.backend.repository.BodyMeasurementRepository;
import com.physiqo.backend.repository.GoalRepository;
import com.physiqo.backend.repository.UserAccountRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/measurements")
public class BodyMeasurementController {

    private static final double LBS_TO_KG = 0.45359237;
    private static final double INCH_TO_CM = 2.54;

    private final BodyMeasurementRepository measurementRepository;
    private final UserAccountRepository userRepository;
    private final GoalRepository goalRepository;

    public BodyMeasurementController(
            BodyMeasurementRepository measurementRepository,
            UserAccountRepository userRepository,
            GoalRepository goalRepository
    ) {
        this.measurementRepository = measurementRepository;
        this.userRepository = userRepository;
        this.goalRepository = goalRepository;
    }

    public static class MeasurementRequest {
        public String date;
        public String weightUnit;
        public String lengthUnit;
        public Boolean confirmDuplicate;
        public Boolean overwrite;
        public Double heightCm;
        public Double weightKg;
        public Double chestCm;
        public Double waistCm;
        public Double abdomenCm;
        public Double hipsCm;
        public Double leftArmCm;
        public Double rightArmCm;
        public Double forearmCm;
        public Double thighCm;
        public Double calfCm;
        public Double neckCm;
        public String notes;
    }

    @GetMapping
    public Map<String, Object> listMeasurements(@RequestParam(required = false) String range) {
        String userId = SecurityUtils.getCurrentUserId();
        List<BodyMeasurement> all = measurementRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);

        String cutoff = resolveRangeCutoff(range);
        List<BodyMeasurement> filtered = cutoff == null
                ? all
                : all.stream().filter(m -> m.getDate() != null && m.getDate().compareTo(cutoff) >= 0).toList();

        BodyMeasurement latest = all.isEmpty() ? null : all.get(0);
        BodyMeasurement previous = all.size() > 1 ? all.get(1) : null;
        String goalType = goalRepository.findByUserId(userId)
                .map(Goal::getGoalType)
                .orElse("maintenance");

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("entries", filtered);
        response.put("allCount", all.size());
        response.put("latest", latest);
        response.put("previous", previous);
        response.put("deltas", computeDeltas(latest, previous));
        response.put("goalType", goalType);
        return response;
    }

    @PostMapping
    public ResponseEntity<BodyMeasurement> createMeasurement(@RequestBody MeasurementRequest req) {
        String userId = SecurityUtils.getCurrentUserId();
        String date = normalizeDate(req.date);

        BodyMeasurement target = new BodyMeasurement();
        applyAndValidate(target, req);

        List<BodyMeasurement> sameDate = measurementRepository.findByUserIdAndDateOrderByCreatedAtDesc(userId, date);
        if (!sameDate.isEmpty()) {
            if (Boolean.TRUE.equals(req.overwrite)) {
                BodyMeasurement existing = sameDate.get(0);
                applyAndValidate(existing, req);
                existing.setDate(date);
                existing.setUpdatedAt(Instant.now());
                BodyMeasurement saved = measurementRepository.save(existing);
                syncUserProfileMetrics(userId, saved);
                return ResponseEntity.ok(saved);
            }
            if (!Boolean.TRUE.equals(req.confirmDuplicate)) {
                throw new ConflictException(
                        "A measurement entry already exists for " + date + ". Confirm to log another or update the existing entry."
                );
            }
        }

        target.setId(null);
        target.setUserId(userId);
        target.setDate(date);
        target.setCreatedAt(Instant.now());
        target.setUpdatedAt(Instant.now());
        BodyMeasurement saved = measurementRepository.save(target);
        syncUserProfileMetrics(userId, saved);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public BodyMeasurement updateMeasurement(@PathVariable String id, @RequestBody MeasurementRequest req) {
        String userId = SecurityUtils.getCurrentUserId();
        BodyMeasurement existing = measurementRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Measurement entry not found"));

        if (req.date != null && !req.date.isBlank()) {
            existing.setDate(normalizeDate(req.date));
        }
        applyAndValidate(existing, req);
        existing.setUpdatedAt(Instant.now());
        BodyMeasurement saved = measurementRepository.save(existing);
        syncUserProfileMetrics(userId, saved);
        return saved;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMeasurement(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        BodyMeasurement existing = measurementRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Measurement entry not found"));
        measurementRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }

    private void applyAndValidate(BodyMeasurement target, MeasurementRequest req) {
        boolean lbs = "lbs".equalsIgnoreCase(req.weightUnit) || "lb".equalsIgnoreCase(req.weightUnit);
        boolean inches = "in".equalsIgnoreCase(req.lengthUnit) || "inches".equalsIgnoreCase(req.lengthUnit);

        Double heightCm = convertLength(req.heightCm, inches);
        Double weightKg = convertWeight(req.weightKg, lbs);
        Double chestCm = convertLength(req.chestCm, inches);
        Double waistCm = convertLength(req.waistCm, inches);
        Double abdomenCm = convertLength(req.abdomenCm, inches);
        Double hipsCm = convertLength(req.hipsCm, inches);
        Double leftArmCm = convertLength(req.leftArmCm, inches);
        Double rightArmCm = convertLength(req.rightArmCm, inches);
        Double forearmCm = convertLength(req.forearmCm, inches);
        Double thighCm = convertLength(req.thighCm, inches);
        Double calfCm = convertLength(req.calfCm, inches);
        Double neckCm = convertLength(req.neckCm, inches);

        validateRange("Height", heightCm, 50.0, 260.0, "cm");
        validateRange("Weight", weightKg, 20.0, 350.0, "kg");
        validateRange("Chest", chestCm, 20.0, 250.0, "cm");
        validateRange("Waist", waistCm, 20.0, 250.0, "cm");
        validateRange("Abdomen", abdomenCm, 20.0, 250.0, "cm");
        validateRange("Hips", hipsCm, 20.0, 250.0, "cm");
        validateRange("Left arm", leftArmCm, 10.0, 100.0, "cm");
        validateRange("Right arm", rightArmCm, 10.0, 100.0, "cm");
        validateRange("Forearm", forearmCm, 10.0, 90.0, "cm");
        validateRange("Thigh", thighCm, 15.0, 140.0, "cm");
        validateRange("Calf", calfCm, 10.0, 100.0, "cm");
        validateRange("Neck", neckCm, 15.0, 90.0, "cm");

        boolean hasAny = heightCm != null || weightKg != null || chestCm != null || waistCm != null
                || abdomenCm != null || hipsCm != null || leftArmCm != null || rightArmCm != null
                || forearmCm != null || thighCm != null || calfCm != null || neckCm != null;
        if (!hasAny) {
            throw new BadRequestException("Enter at least one body measurement value");
        }

        target.setHeightCm(heightCm);
        target.setWeightKg(weightKg);
        target.setChestCm(chestCm);
        target.setWaistCm(waistCm);
        target.setAbdomenCm(abdomenCm);
        target.setHipsCm(hipsCm);
        target.setLeftArmCm(leftArmCm);
        target.setRightArmCm(rightArmCm);
        target.setForearmCm(forearmCm);
        target.setThighCm(thighCm);
        target.setCalfCm(calfCm);
        target.setNeckCm(neckCm);
        target.setNotes(req.notes != null && !req.notes.isBlank() ? req.notes.trim() : null);
    }

    private void syncUserProfileMetrics(String userId, BodyMeasurement saved) {
        if (saved.getWeightKg() == null && saved.getHeightCm() == null) return;
        UserAccount user = userRepository.findById(userId).orElse(null);
        if (user == null) return;

        List<BodyMeasurement> latestList = measurementRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);
        if (!latestList.isEmpty() && latestList.get(0).getId().equals(saved.getId())) {
            if (saved.getWeightKg() != null) user.setCurrentWeight(saved.getWeightKg());
            if (saved.getHeightCm() != null) user.setHeight(saved.getHeightCm());
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);
        }
    }

    private String normalizeDate(String date) {
        if (date == null || date.isBlank()) return LocalDate.now().toString();
        try {
            return LocalDate.parse(date.trim()).toString();
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid measurement date format (expected YYYY-MM-DD)");
        }
    }

    private String resolveRangeCutoff(String range) {
        if (range == null || range.isBlank() || "all".equalsIgnoreCase(range)) return null;
        LocalDate now = LocalDate.now();
        return switch (range.toLowerCase()) {
            case "7d" -> now.minusDays(7).toString();
            case "30d" -> now.minusDays(30).toString();
            case "90d" -> now.minusDays(90).toString();
            case "6m" -> now.minusMonths(6).toString();
            case "1y" -> now.minusYears(1).toString();
            default -> null;
        };
    }

    private Double convertLength(Double val, boolean inches) {
        if (val == null) return null;
        double metric = inches ? val * INCH_TO_CM : val;
        return Math.round(metric * 100.0) / 100.0;
    }

    private Double convertWeight(Double val, boolean lbs) {
        if (val == null) return null;
        double metric = lbs ? val * LBS_TO_KG : val;
        return Math.round(metric * 100.0) / 100.0;
    }

    private void validateRange(String field, Double value, double min, double max, String unit) {
        if (value == null) return;
        if (Double.isNaN(value) || Double.isInfinite(value) || value < min || value > max) {
            throw new BadRequestException(field + " must be between " + min + " and " + max + " " + unit);
        }
    }

    private Map<String, Double> computeDeltas(BodyMeasurement latest, BodyMeasurement previous) {
        Map<String, Double> deltas = new LinkedHashMap<>();
        if (latest == null || previous == null) return deltas;
        putDelta(deltas, "heightCm", latest.getHeightCm(), previous.getHeightCm());
        putDelta(deltas, "weightKg", latest.getWeightKg(), previous.getWeightKg());
        putDelta(deltas, "chestCm", latest.getChestCm(), previous.getChestCm());
        putDelta(deltas, "waistCm", latest.getWaistCm(), previous.getWaistCm());
        putDelta(deltas, "abdomenCm", latest.getAbdomenCm(), previous.getAbdomenCm());
        putDelta(deltas, "hipsCm", latest.getHipsCm(), previous.getHipsCm());
        putDelta(deltas, "leftArmCm", latest.getLeftArmCm(), previous.getLeftArmCm());
        putDelta(deltas, "rightArmCm", latest.getRightArmCm(), previous.getRightArmCm());
        putDelta(deltas, "forearmCm", latest.getForearmCm(), previous.getForearmCm());
        putDelta(deltas, "thighCm", latest.getThighCm(), previous.getThighCm());
        putDelta(deltas, "calfCm", latest.getCalfCm(), previous.getCalfCm());
        putDelta(deltas, "neckCm", latest.getNeckCm(), previous.getNeckCm());
        return deltas;
    }

    private void putDelta(Map<String, Double> deltas, String key, Double curr, Double prev) {
        if (curr != null && prev != null) {
            deltas.put(key, Math.round((curr - prev) * 100.0) / 100.0);
        }
    }
}
