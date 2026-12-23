package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.UserAccount;
import com.physiqo.backend.repository.UserAccountRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.util.Base64;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final UserAccountRepository userRepository;

    public ProfileController(UserAccountRepository userRepository) {
        this.userRepository = userRepository;
    }

    private UserAccount getCurrentUser() {
        String userId = SecurityUtils.getCurrentUserId();
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User profile not found"));
    }

    @GetMapping
    public UserAccount getProfile() {
        return getCurrentUser();
    }

    @PutMapping
    public UserAccount updateProfile(@RequestBody UserAccount incoming) {
        UserAccount user = getCurrentUser();
        if (incoming.getFirstName() != null) user.setFirstName(incoming.getFirstName());
        if (incoming.getLastName() != null) user.setLastName(incoming.getLastName());
        if (incoming.getAge() != null) user.setAge(incoming.getAge());
        if (incoming.getGender() != null) user.setGender(incoming.getGender());
        if (incoming.getHeight() != null) user.setHeight(incoming.getHeight());
        if (incoming.getCurrentWeight() != null) user.setCurrentWeight(incoming.getCurrentWeight());
        if (incoming.getTargetWeight() != null) user.setTargetWeight(incoming.getTargetWeight());
        if (incoming.getActivityLevel() != null) user.setActivityLevel(incoming.getActivityLevel());
        if (incoming.getDailyWaterGoal() != null) user.setDailyWaterGoal(incoming.getDailyWaterGoal());
        if (incoming.getProfileImageUrl() != null) user.setProfileImageUrl(incoming.getProfileImageUrl());
        user.setUpdatedAt(Instant.now());
        return userRepository.save(user);
    }

    @PostMapping("/avatar")
    public UserAccount uploadAvatar(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Avatar image file is required");
        }
        String contentType = file.getContentType() != null ? file.getContentType() : "image/png";
        if (!contentType.startsWith("image/")) {
            throw new BadRequestException("Only image files are allowed");
        }
        if (file.getSize() > 5L * 1024 * 1024) {
            throw new BadRequestException("Image size must be 5MB or less");
        }

        try {
            UserAccount user = getCurrentUser();
            String base64 = Base64.getEncoder().encodeToString(file.getBytes());
            user.setProfileImageUrl("data:" + contentType + ";base64," + base64);
            user.setUpdatedAt(Instant.now());
            return userRepository.save(user);
        } catch (IOException e) {
            throw new BadRequestException("Failed to read uploaded avatar image");
        }
    }
}
