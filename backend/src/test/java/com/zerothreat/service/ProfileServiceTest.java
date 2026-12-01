package com.zerothreat.service;

import com.zerothreat.entity.User;
import com.zerothreat.entity.UserIdentity;
import com.zerothreat.repository.UserIdentityRepository;
import com.zerothreat.repository.UserPhotoRepository;
import com.zerothreat.repository.UserRepository;
import com.zerothreat.security.JwtTokenProvider;
import com.zerothreat.service.ProfileService.ProfileException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ProfileServiceTest {

    private final UserRepository users = mock(UserRepository.class);
    private final UserIdentityRepository identities = mock(UserIdentityRepository.class);
    private final UserPhotoRepository photos = mock(UserPhotoRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final JwtTokenProvider tokens = mock(JwtTokenProvider.class);
    private final ProfileService service = new ProfileService(users, identities, photos, new PhotoProcessor(), encoder, tokens);
    private final User alice = new User();

    @BeforeEach
    void setUp() {
        alice.setId(7L);
        alice.setUsername("alice");
        alice.setEmail("alice@example.org");
        alice.setPassword("old-hash");
        when(users.findByUsername("alice")).thenReturn(Optional.of(alice));
        when(users.save(any())).thenAnswer(call -> call.getArgument(0));
        when(tokens.generateToken("alice")).thenReturn("new-token");
    }

    @Test
    void cleansTheDisplayedName() {
        assertThat(service.rename("alice", "  Alice\u0000 Dupont\u202E ").displayName()).isEqualTo("Alice Dupont");
        assertThat(service.rename("alice", "   ").displayName()).isNull();
        assertThat(alice.getUsername()).isEqualTo("alice");
    }

    @Test
    void changingThePasswordClosesOtherSessions() {
        when(encoder.matches("current", "old-hash")).thenReturn(true);
        when(encoder.encode("next-password")).thenReturn("new-hash");
        long before = Instant.now().getEpochSecond();

        assertThat(service.changePassword("alice", "current", "next-password").getToken()).isEqualTo("new-token");

        assertThat(alice.getPassword()).isEqualTo("new-hash");
        assertThat(alice.getTokensValidFrom()).isGreaterThanOrEqualTo(before);
    }

    @Test
    void refusesAWrongCurrentPassword() {
        assertThatThrownBy(() -> service.changePassword("alice", "guess", "next-password"))
                .isInstanceOf(ProfileException.class).hasMessage("wrong_password");
        assertThat(alice.getPassword()).isEqualTo("old-hash");
        assertThat(alice.getTokensValidFrom()).isZero();
    }

    @Test
    void aSessionCannotGiveAPasswordToAProviderAccount() {
        alice.setPasswordSet(false);
        assertThatThrownBy(() -> service.changePassword("alice", "anything", "next-password")).hasMessage("no_password");
    }

    @Test
    void keepsTheLastWayIn() {
        alice.setPasswordSet(false);
        when(identities.findByUserId(7L)).thenReturn(List.of(new UserIdentity(alice, "google", "1")));
        assertThatThrownBy(() -> service.unlink("alice", "google")).hasMessage("last_sign_in");
        verify(identities, never()).deleteAll(any());
    }

    @Test
    void unlinksWhenAPasswordRemains() {
        UserIdentity google = new UserIdentity(alice, "google", "1");
        when(identities.findByUserId(7L)).thenReturn(List.of(google));
        service.unlink("alice", "google");
        verify(identities).deleteAll(List.of(google));
    }
}
