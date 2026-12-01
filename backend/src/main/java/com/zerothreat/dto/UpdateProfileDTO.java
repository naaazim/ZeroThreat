package com.zerothreat.dto;

import jakarta.validation.constraints.Size;

public record UpdateProfileDTO(@Size(max = 60) String displayName) {
}
