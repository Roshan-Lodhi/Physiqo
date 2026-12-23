package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.WaterIntake;
import com.physiqo.backend.repository.WaterIntakeRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/water")
public class WaterController {

    private final WaterIntakeRepository waterRepository;

    public WaterController(WaterIntakeRepository waterRepository) {
        this.waterRepository = waterRepository;
    }

    @GetMapping
    public List<WaterIntake> listWater(@RequestParam(required = false) String date) {
        String userId = SecurityUtils.getCurrentUserId();
        if (date != null && !date.isBlank()) {
            return waterRepository.findByUserIdAndDateOrderByTimeLoggedDesc(userId, date);
        }
        return waterRepository.findByUserIdOrderByTimeLoggedDesc(userId);
    }

    @PostMapping
    public ResponseEntity<WaterIntake> addWater(@RequestBody WaterIntake entry) {
        if (entry.getAmountMl() == null || entry.getAmountMl() <= 0) {
            throw new BadRequestException("Water amount must be greater than 0");
        }
        String userId = SecurityUtils.getCurrentUserId();
        entry.setId(null);
        entry.setUserId(userId);
        if (entry.getDate() == null || entry.getDate().isBlank()) {
            entry.setDate(LocalDate.now().toString());
        }
        if (entry.getTimeLogged() == null) {
            entry.setTimeLogged(Instant.now());
        }
        entry.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(waterRepository.save(entry));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWater(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        WaterIntake existing = waterRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Water entry not found"));
        waterRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }
}
