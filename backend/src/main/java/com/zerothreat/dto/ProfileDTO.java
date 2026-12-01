package com.zerothreat.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * @param photo data URL, null when there is none
 */
public record ProfileDTO(Long id, String username, String displayName, String email, LocalDateTime createdAt,
        boolean passwordSet, List<String> providers, String photo) {
}
