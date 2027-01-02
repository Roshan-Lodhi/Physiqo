package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.PersonalRecord;
import com.physiqo.backend.repository.PersonalRecordRepository;
import com.physiqo.backend.security.SecurityUtils;
import com.physiqo.backend.service.PersonalRecordService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/prs")
public class PersonalRecordController {

    private final PersonalRecordRepository prRepository;
    private final PersonalRecordService prService;

    public PersonalRecordController(PersonalRecordRepository prRepository, PersonalRecordService prService) {
        this.prRepository = prRepository;
        this.prService = prService;
    }

    @GetMapping
    public Map<String, Object> getPersonalRecords() {
        String userId = SecurityUtils.getCurrentUserId();
        return prService.buildPrDashboard(userId);
    }

    @PostMapping
    public ResponseEntity<PersonalRecord> createManualPr(@RequestBody PersonalRecord incoming) {
        if (incoming.getExercise() == null || incoming.getExercise().isBlank()) {
            throw new BadRequestException("Exercise name is required");
        }
        if (incoming.getValue() == null || incoming.getValue() <= 0) {
            throw new BadRequestException("PR value must be greater than 0");
        }
        String userId = SecurityUtils.getCurrentUserId();
        String exName = incoming.getExercise().trim();
        String exKey = PersonalRecordService.normalizeKey(exName);
        String metricType = (incoming.getMetricType() != null && !incoming.getMetricType().isBlank())
                ? incoming.getMetricType().trim()
                : "max_weight";
        String unit = (incoming.getUnit() != null && !incoming.getUnit().isBlank())
                ? incoming.getUnit().trim()
                : defaultUnitForMetric(metricType);
        String date = (incoming.getDate() != null && !incoming.getDate().isBlank())
                ? incoming.getDate().trim()
                : LocalDate.now().toString();

        PersonalRecord pr = new PersonalRecord();
        pr.setId(null);
        pr.setUserId(userId);
        pr.setExercise(exName);
        pr.setExerciseKey(exKey);
        pr.setMetricType(metricType);
        pr.setValue(incoming.getValue());
        pr.setUnit(unit);
        pr.setDate(date);
        pr.setSource("manual");
        pr.setNotes(incoming.getNotes());
        pr.setDedupKey(PersonalRecordService.buildDedupKey(userId, exKey, metricType, "manual-" + UUID.randomUUID()));
        pr.setCreatedAt(Instant.now());
        pr.setUpdatedAt(Instant.now());

        return ResponseEntity.status(HttpStatus.CREATED).body(prRepository.save(pr));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePr(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        PersonalRecord existing = prRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Personal record not found"));
        prRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }

    private String defaultUnitForMetric(String metricType) {
        return switch (metricType) {
            case "max_reps" -> "reps";
            case "max_sets" -> "sets";
            case "max_volume" -> "kg_vol";
            case "best_duration", "best_cardio_time" -> "sec";
            case "best_cardio_distance" -> "km";
            default -> "kg";
        };
    }
}
