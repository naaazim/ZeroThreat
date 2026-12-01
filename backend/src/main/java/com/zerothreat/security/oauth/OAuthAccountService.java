package com.zerothreat.security.oauth;

import com.zerothreat.dto.AuthResponseDTO;
import com.zerothreat.entity.User;
import com.zerothreat.entity.UserIdentity;
import com.zerothreat.repository.UserIdentityRepository;
import com.zerothreat.repository.UserRepository;
import com.zerothreat.security.JwtTokenProvider;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class OAuthAccountService {

    /** The code is unknown, expired, already used, or belongs to another browser. */
    public static class InvalidCodeException extends RuntimeException {
    }

    /** A local account already uses this email: its owner has to confirm with the password. */
    public static class LinkRequiredException extends RuntimeException {
        private final String provider;

        public LinkRequiredException(String provider) {
            this.provider = provider;
        }

        public String getProvider() {
            return provider;
        }
    }

    /** The external account cannot be linked to the signed-in user. */
    public static class LinkRefusedException extends RuntimeException {
    }

    private final UserRepository userRepository;
    private final UserIdentityRepository identityRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final PendingSignIns pendingSignIns;

    public OAuthAccountService(UserRepository userRepository, UserIdentityRepository identityRepository,
            PasswordEncoder passwordEncoder, JwtTokenProvider tokenProvider, PendingSignIns pendingSignIns) {
        this.userRepository = userRepository;
        this.identityRepository = identityRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
        this.pendingSignIns = pendingSignIns;
    }

    /**
     * Signs in, creating the account on first use.
     * An existing account with the same email is never joined silently: local emails are not
     * verified, so someone could have registered this address beforehand to take it over.
     */
    @Transactional
    public AuthResponseDTO signIn(String code, String verifier) {
        ExternalIdentity identity = pendingSignIns.find(code, verifier).orElseThrow(InvalidCodeException::new);

        Optional<User> known = identityRepository
                .findByProviderAndSubject(identity.provider(), identity.subject())
                .map(UserIdentity::getUser);
        if (known.isEmpty()) {
            if (identity.email() == null) {
                throw new InvalidCodeException();
            }
            if (userRepository.existsByEmailIgnoreCase(identity.email())) {
                // The code stays valid so that it can be used to link
                throw new LinkRequiredException(identity.provider());
            }
        }

        pendingSignIns.consume(code, verifier).orElseThrow(InvalidCodeException::new);
        User user = known.orElseGet(() -> createUser(identity));
        return new AuthResponseDTO(tokenProvider.generateToken(user.getUsername()), user.getId(),
                user.getUsername(), user.getEmail());
    }

    /**
     * Links the external account to the user who has just signed in with the password.
     */
    @Transactional
    public void link(String code, String verifier, String username) {
        ExternalIdentity identity = pendingSignIns.consume(code, verifier).orElseThrow(InvalidCodeException::new);
        User user = userRepository.findByUsername(username).orElseThrow(LinkRefusedException::new);
        if (!user.getEmail().equalsIgnoreCase(identity.email())) {
            throw new LinkRefusedException();
        }
        Optional<UserIdentity> existing = identityRepository
                .findByProviderAndSubject(identity.provider(), identity.subject());
        if (existing.isPresent()) {
            if (!existing.get().getUser().getId().equals(user.getId())) {
                throw new LinkRefusedException();
            }
            return;
        }
        identityRepository.save(new UserIdentity(user, identity.provider(), identity.subject()));
    }

    private User createUser(ExternalIdentity identity) {
        User user = new User();
        user.setUsername(availableUsername(identity));
        user.setEmail(identity.email());
        // Nobody knows this password: the account only opens through the provider
        user.setPassword(passwordEncoder.encode(UUID.randomUUID().toString() + UUID.randomUUID()));
        user.setPasswordSet(false);
        User saved = userRepository.save(user);
        identityRepository.save(new UserIdentity(saved, identity.provider(), identity.subject()));
        return saved;
    }

    private String availableUsername(ExternalIdentity identity) {
        String source = identity.suggestedUsername() != null ? identity.suggestedUsername()
                : identity.email().substring(0, identity.email().indexOf('@'));
        String base = Normalizer.normalize(source, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9._-]", "");
        if (base.length() < 3) {
            base = "user-" + base;
        }
        base = base.substring(0, Math.min(base.length(), 40));
        String candidate = base;
        for (int i = 2; userRepository.existsByUsername(candidate); i++) {
            candidate = base + "-" + i;
        }
        return candidate;
    }
}
