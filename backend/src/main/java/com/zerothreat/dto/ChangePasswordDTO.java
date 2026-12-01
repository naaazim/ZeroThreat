package com.zerothreat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// BCrypt ignores what comes after 72 bytes
public record ChangePasswordDTO(@NotBlank String currentPassword, @NotBlank @Size(min = 6, max = 72) String newPassword) {
}
