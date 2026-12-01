package com.zerothreat.controller;

import com.zerothreat.dto.AuthResponseDTO;
import com.zerothreat.dto.ChangePasswordDTO;
import com.zerothreat.dto.ProfileDTO;
import com.zerothreat.dto.UpdateProfileDTO;
import com.zerothreat.service.PhotoProcessor;
import com.zerothreat.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ProfileDTO get(Principal principal) {
        return profileService.get(principal.getName());
    }

    @PutMapping
    public ProfileDTO update(@Valid @RequestBody UpdateProfileDTO request, Principal principal) {
        return profileService.rename(principal.getName(), request.displayName());
    }

    @PutMapping("/photo")
    public ProfileDTO setPhoto(@RequestParam("photo") MultipartFile photo, Principal principal) throws IOException {
        return profileService.setPhoto(principal.getName(), photo.getBytes());
    }

    @DeleteMapping("/photo")
    public ProfileDTO removePhoto(Principal principal) {
        return profileService.removePhoto(principal.getName());
    }

    @PutMapping("/password")
    public AuthResponseDTO changePassword(@Valid @RequestBody ChangePasswordDTO request, Principal principal) {
        return profileService.changePassword(principal.getName(), request.currentPassword(), request.newPassword());
    }

    @DeleteMapping("/identities/{provider}")
    public ProfileDTO unlink(@PathVariable String provider, Principal principal) {
        return profileService.unlink(principal.getName(), provider);
    }

    // 400 and not 401: a wrong current password must not sign the user out
    @ExceptionHandler(ProfileService.ProfileException.class)
    public ResponseEntity<Map<String, String>> onRefused(ProfileService.ProfileException e) {
        return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
    }

    @ExceptionHandler(PhotoProcessor.InvalidPhotoException.class)
    public ResponseEntity<Map<String, String>> onInvalidPhoto() {
        return ResponseEntity.badRequest().body(Map.of("error", "invalid_photo"));
    }
}
