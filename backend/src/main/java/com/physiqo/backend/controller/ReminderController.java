package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.Reminder;
import com.physiqo.backend.repository.ReminderRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

    private final ReminderRepository reminderRepository;

    public ReminderController(ReminderRepository reminderRepository) {
        this.reminderRepository = reminderRepository;
    }

    @GetMapping
    public List<Reminder> listReminders() {
        String userId = SecurityUtils.getCurrentUserId();
        return reminderRepository.findByUserIdOrderByTimeAsc(userId);
    }

    @PostMapping
    public ResponseEntity<Reminder> createReminder(@RequestBody Reminder reminder) {
        if (reminder.getTitle() == null || reminder.getTitle().isBlank()) {
            throw new BadRequestException("Reminder title is required");
        }
        String userId = SecurityUtils.getCurrentUserId();
        reminder.setId(null);
        reminder.setUserId(userId);
        if (reminder.getType() == null || reminder.getType().isBlank()) {
            reminder.setType("workout");
        }
        if (reminder.getTime() == null || reminder.getTime().isBlank()) {
            reminder.setTime("09:00");
        }
        if (reminder.getIsActive() == null) {
            reminder.setIsActive(true);
        }
        reminder.setCreatedAt(Instant.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(reminderRepository.save(reminder));
    }

    @PutMapping("/{id}")
    public Reminder updateReminder(@PathVariable String id, @RequestBody Reminder incoming) {
        String userId = SecurityUtils.getCurrentUserId();
        Reminder existing = reminderRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found"));

        if (incoming.getType() != null) existing.setType(incoming.getType());
        if (incoming.getTitle() != null) existing.setTitle(incoming.getTitle());
        if (incoming.getTime() != null) existing.setTime(incoming.getTime());
        if (incoming.getDaysOfWeek() != null) existing.setDaysOfWeek(incoming.getDaysOfWeek());
        if (incoming.getIsActive() != null) existing.setIsActive(incoming.getIsActive());
        return reminderRepository.save(existing);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReminder(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        Reminder existing = reminderRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found"));
        reminderRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }
}
