package com.physiqo.backend.controller;

import com.physiqo.backend.model.WearableImport;
import com.physiqo.backend.repository.WearableImportRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/wearables")
public class WearableController {

    private final WearableImportRepository wearableRepository;

    public WearableController(WearableImportRepository wearableRepository) {
        this.wearableRepository = wearableRepository;
    }

    @GetMapping
    public List<WearableImport> listImports() {
        String userId = SecurityUtils.getCurrentUserId();
        return wearableRepository.findByUserIdOrderByImportDateDesc(userId);
    }

    @PostMapping
    public ResponseEntity<WearableImport> createImport(@RequestBody WearableImport entry) {
        String userId = SecurityUtils.getCurrentUserId();
        entry.setId(null);
        entry.setUserId(userId);
        if (entry.getImportDate() == null || entry.getImportDate().isBlank()) {
            entry.setImportDate(LocalDate.now().toString());
        }
        if (entry.getSource() == null || entry.getSource().isBlank()) {
            entry.setSource("manual");
        }
        entry.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(wearableRepository.save(entry));
    }
}
