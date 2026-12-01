package com.zerothreat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LaunchScanRequestDTO {

    @NotBlank(message = "Target IP/URL is required")
    // The scans.target column holds 255 characters, scheme included
    @Size(max = 240, message = "Target is too long")
    private String target;
}
