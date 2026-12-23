package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.SleepLog;
import com.physiqo.backend.repository.SleepLogRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/sleep")
public class SleepController {

    private final SleepLogRepository sleepRepository;

    public SleepController(SleepLogRepository sleepRepository) {
        this.sleepRepository = sleepRepository;
    }

    @GetMapping
    public List<SleepLog> listSleepLogs() {
        String userId = SecurityUtils.getCurrentUserId();
        return sleepRepository.findByUserIdOrderByDateDesc(userId);
    }

    @PostMapping
    public ResponseEntity<SleepLog> createSleepLog(@RequestBody SleepLog log) {
        if (log.getSleepStart() == null || log.getSleepEnd() == null) {
            throw new BadRequestException("sleepStart and sleepEnd are required");
        }
        String userId = SecurityUtils.getCurrentUserId();
        log.setId(null);
        log.setUserId(userId);
        if (log.getDate() == null || log.getDate().isBlank()) {
            log.setDate(LocalDate.now().toString());
        }
        log.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(sleepRepository.save(log));
    }

    @PutMapping("/{id}")
    public SleepLog updateSleepLog(@PathVariable String id, @RequestBody SleepLog incoming) {
        String userId = SecurityUtils.getCurrentUserId();
        SleepLog existing = sleepRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Sleep log not found"));

        if (incoming.getDate() != null) existing.setDate(incoming.getDate());
        if (incoming.getSleepStart() != null) existing.setSleepStart(incoming.getSleepStart());
        if (incoming.getSleepEnd() != null) existing.setSleepEnd(incoming.getSleepEnd());
        if (incoming.getQualityRating() != null) existing.setQualityRating(incoming.getQualityRating());
        existing.setNotes(incoming.getNotes());
        return sleepRepository.save(existing);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSleepLog(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        SleepLog existing = sleepRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Sleep log not found"));
        sleepRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }
}
