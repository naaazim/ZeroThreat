package com.zerothreat.service;

import com.zerothreat.dto.AuthResponseDTO;
import com.zerothreat.dto.ProfileDTO;
import com.zerothreat.entity.User;
import com.zerothreat.entity.UserIdentity;
import com.zerothreat.entity.UserPhoto;
import com.zerothreat.repository.UserIdentityRepository;
import com.zerothreat.repository.UserPhotoRepository;
import com.zerothreat.repository.UserRepository;
import com.zerothreat.security.JwtTokenProvider;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Base64;
import java.util.List;

/**
 * Everything here acts on the signed-in user only: no method takes a user id.
 * The username never changes, because session tokens are issued in its name.
 */
@Service
public class ProfileService {

    /** The reason is a code the frontend translates. */
    public static class ProfileException extends RuntimeException {
        public ProfileException(String reason) {
            super(reason);
        }
    }

    private final UserRepository userRepository;
    private final UserIdentityRepository identityRepository;
    private final UserPhotoRepository photoRepository;
    private final PhotoProcessor photoProcessor;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    public ProfileService(UserRepository userRepository, UserIdentityRepository identityRepository,
            UserPhotoRepository photoRepository, PhotoProcessor photoProcessor, PasswordEncoder passwordEncoder,
            JwtTokenProvider tokenProvider) {
        this.userRepository = userRepository;
        this.identityRepository = identityRepository;
        this.photoRepository = photoRepository;
        this.photoProcessor = photoProcessor;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
    }

    @Transactional(readOnly = true)
    public ProfileDTO get(String username) {
        return toDTO(find(username));
    }

    @Transactional
    public ProfileDTO rename(String username, String displayName) {
        User user = find(username);
        String cleaned = displayName == null ? "" : displayName.replaceAll("\\p{C}", "").strip();
        user.setDisplayName(cleaned.isEmpty() ? null : cleaned);
        return toDTO(userRepository.save(user));
    }

    @Transactional
    public ProfileDTO setPhoto(String username, byte[] upload) {
        User user = find(username);
        photoRepository.save(new UserPhoto(user.getId(), photoProcessor.toSquareJpeg(upload)));
        return toDTO(user);
    }

    @Transactional
    public ProfileDTO removePhoto(String username) {
        User user = find(username);
        photoRepository.findById(user.getId()).ifPresent(photoRepository::delete);
        photoRepository.flush();
        return toDTO(user);
    }

    /**
     * Closes every other session and returns a new token for this one.
     */
    @Transactional
    public AuthResponseDTO changePassword(String username, String current, String next) {
        User user = find(username);
        // An account opened with Google or GitHub has no password to confirm: a stolen session
        // must not be enough to give it one
        if (!user.isPasswordSet()) {
            throw new ProfileException("no_password");
        }
        if (!passwordEncoder.matches(current, user.getPassword())) {
            throw new ProfileException("wrong_password");
        }
        user.setPassword(passwordEncoder.encode(next));
        user.setTokensValidFrom(Instant.now().getEpochSecond());
        userRepository.save(user);
        return new AuthResponseDTO(tokenProvider.generateToken(username), user.getId(), user.getUsername(), user.getEmail());
    }

    @Transactional
    public ProfileDTO unlink(String username, String provider) {
        User user = find(username);
        List<UserIdentity> identities = identityRepository.findByUserId(user.getId());
        List<UserIdentity> removed = identities.stream().filter(i -> i.getProvider().equals(provider)).toList();
        // Never remove the last way in
        if (!user.isPasswordSet() && identities.size() == removed.size()) {
            throw new ProfileException("last_sign_in");
        }
        identityRepository.deleteAll(removed);
        identityRepository.flush();
        return toDTO(user);
    }

    private User find(String username) {
        return userRepository.findByUsername(username).orElseThrow(() -> new ProfileException("unknown_user"));
    }

    private ProfileDTO toDTO(User user) {
        String photo = photoRepository.findById(user.getId())
                .map(p -> "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(p.getImage()))
                .orElse(null);
        List<String> providers = identityRepository.findByUserId(user.getId()).stream()
                .map(UserIdentity::getProvider).distinct().sorted().toList();
        return new ProfileDTO(user.getId(), user.getUsername(), user.getDisplayName(), user.getEmail(),
                user.getCreatedAt(), user.isPasswordSet(), providers, photo);
    }
}
