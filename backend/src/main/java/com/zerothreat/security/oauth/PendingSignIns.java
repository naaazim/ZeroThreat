package com.zerothreat.security.oauth;

import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Short-lived codes handed to the browser after a successful sign-in, so that no token
 * ever appears in a URL. A code only works with the verifier kept by the browser that
 * started the sign-in: a link carrying someone else's code is useless.
 * Kept in memory: enough for a single backend instance.
 */
@Component
public class PendingSignIns {

    static final Duration LIFETIME = Duration.ofMinutes(10);
    private static final int MAX_PENDING = 10_000;

    private record Entry(ExternalIdentity identity, String challenge, Instant expiresAt) {
    }

    private final Map<String, Entry> entries = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final Clock clock;

    public PendingSignIns() {
        this(Clock.systemUTC());
    }

    PendingSignIns(Clock clock) {
        this.clock = clock;
    }

    public String create(ExternalIdentity identity, String challenge) {
        Instant now = clock.instant();
        entries.values().removeIf(entry -> entry.expiresAt().isBefore(now));
        if (entries.size() >= MAX_PENDING) {
            throw new IllegalStateException("Too many pending sign-ins");
        }
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        entries.put(code, new Entry(identity, challenge, now.plus(LIFETIME)));
        return code;
    }

    /** Reads without consuming. */
    public Optional<ExternalIdentity> find(String code, String verifier) {
        return Optional.ofNullable(entries.get(code)).filter(entry -> isValid(entry, verifier)).map(Entry::identity);
    }

    /** A code can be consumed once. */
    public Optional<ExternalIdentity> consume(String code, String verifier) {
        Entry entry = entries.get(code);
        if (entry == null || !isValid(entry, verifier) || !entries.remove(code, entry)) {
            return Optional.empty();
        }
        return Optional.of(entry.identity());
    }

    private boolean isValid(Entry entry, String verifier) {
        return !entry.expiresAt().isBefore(clock.instant())
                && MessageDigest.isEqual(
                        challengeOf(verifier).getBytes(StandardCharsets.US_ASCII),
                        entry.challenge().getBytes(StandardCharsets.US_ASCII));
    }

    static String challengeOf(String verifier) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
