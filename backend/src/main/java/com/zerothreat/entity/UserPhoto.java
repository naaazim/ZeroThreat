package com.zerothreat.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_photos")
@Getter
@NoArgsConstructor
public class UserPhoto {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false)
    private byte[] image;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public UserPhoto(Long userId, byte[] image) {
        this.userId = userId;
        this.image = image;
        this.updatedAt = LocalDateTime.now();
    }
}
