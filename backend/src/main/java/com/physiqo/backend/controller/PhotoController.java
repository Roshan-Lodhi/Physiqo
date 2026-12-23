package com.physiqo.backend.controller;

import com.physiqo.backend.exception.ApiExceptions.BadRequestException;
import com.physiqo.backend.exception.ApiExceptions.ResourceNotFoundException;
import com.physiqo.backend.model.ProgressPhoto;
import com.physiqo.backend.repository.ProgressPhotoRepository;
import com.physiqo.backend.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;

@RestController
@RequestMapping("/api/photos")
public class PhotoController {

    private final ProgressPhotoRepository photoRepository;

    public PhotoController(ProgressPhotoRepository photoRepository) {
        this.photoRepository = photoRepository;
    }

    @GetMapping
    public List<ProgressPhoto> listPhotos() {
        String userId = SecurityUtils.getCurrentUserId();
        return photoRepository.findByUserIdOrderByDateDescCreatedAtDesc(userId);
    }

    @PostMapping
    public ResponseEntity<ProgressPhoto> uploadPhoto(
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) String date,
            @RequestParam(required = false) Double weight,
            @RequestParam(required = false) String notes,
            @RequestParam(required = false) String photoType,
            @RequestParam(required = false, name = "photo_type") String photoTypeSnake
    ) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Photo file is required");
        }
        String contentType = file.getContentType() != null ? file.getContentType() : "image/jpeg";
        if (!contentType.startsWith("image/")) {
            throw new BadRequestException("Only image files are allowed");
        }
        if (file.getSize() > 8L * 1024 * 1024) {
            throw new BadRequestException("Photo size must be 8MB or less");
        }

        try {
            String userId = SecurityUtils.getCurrentUserId();
            String base64 = Base64.getEncoder().encodeToString(file.getBytes());

            ProgressPhoto photo = new ProgressPhoto();
            photo.setUserId(userId);
            photo.setPhotoUrl("data:" + contentType + ";base64," + base64);
            photo.setDate(date != null && !date.isBlank() ? date : LocalDate.now().toString());
            photo.setWeight(weight);
            photo.setNotes(notes);
            String resolvedType = photoType != null ? photoType : (photoTypeSnake != null ? photoTypeSnake : "front");
            photo.setPhotoType(resolvedType);
            photo.setCreatedAt(Instant.now());

            return ResponseEntity.status(HttpStatus.CREATED).body(photoRepository.save(photo));
        } catch (IOException e) {
            throw new BadRequestException("Failed to read uploaded photo");
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePhoto(@PathVariable String id) {
        String userId = SecurityUtils.getCurrentUserId();
        ProgressPhoto existing = photoRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Photo not found"));
        photoRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }
}
