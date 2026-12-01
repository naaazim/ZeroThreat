package com.zerothreat.security.oauth;

import com.zerothreat.dto.AuthResponseDTO;
import com.zerothreat.entity.User;
import com.zerothreat.entity.UserIdentity;
import com.zerothreat.repository.UserIdentityRepository;
import com.zerothreat.repository.UserRepository;
import com.zerothreat.security.JwtTokenProvider;
import com.zerothreat.security.oauth.OAuthAccountService.InvalidCodeException;
import com.zerothreat.security.oauth.OAuthAccountService.LinkRefusedException;
import com.zerothreat.security.oauth.OAuthAccountService.LinkRequiredException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class OAuthAccountServiceTest {

    private static final String VERIFIER = "verifier-kept-by-the-browser";
    private static final ExternalIdentity GITHUB = new ExternalIdentity("github", "42", "alice@example.org", "Alice.Dév");

    private final UserRepository users = mock(UserRepository.class);
    private final UserIdentityRepository identities = mock(UserIdentityRepository.class);
    private final JwtTokenProvider tokens = mock(JwtTokenProvider.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final PendingSignIns pending = new PendingSignIns();
    private OAuthAccountService service;

    @BeforeEach
    void setUp() {
        service = new OAuthAccountService(users, identities, encoder, tokens, pending);
        when(tokens.generateToken(anyString())).thenReturn("jwt");
        when(encoder.encode(anyString())).thenReturn("hash");
        when(users.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    private String code(ExternalIdentity identity) {
        return pending.create(identity, PendingSignIns.challengeOf(VERIFIER));
    }

    private static User user(long id, String username, String email) {
        User user = new User();
        user.setId(id);
        user.setUsername(username);
        user.setEmail(email);
        return user;
    }

    @Test
    void createsTheAccountOnFirstSignIn() {
        AuthResponseDTO response = service.signIn(code(GITHUB), VERIFIER);

        assertThat(response.getUsername()).isEqualTo("alice.dev");
        assertThat(response.getToken()).isEqualTo("jwt");
        ArgumentCaptor<UserIdentity> saved = ArgumentCaptor.forClass(UserIdentity.class);
        verify(identities).save(saved.capture());
        assertThat(saved.getValue().getSubject()).isEqualTo("42");
    }

    @Test
    void avoidsTakenUsernames() {
        when(users.existsByUsername("alice.dev")).thenReturn(true);
        when(users.existsByUsername("alice.dev-2")).thenReturn(true);
        assertThat(service.signIn(code(GITHUB), VERIFIER).getUsername()).isEqualTo("alice.dev-3");
    }

    @Test
    void recognisesAKnownIdentityEvenIfItsEmailChanged() {
        when(identities.findByProviderAndSubject("github", "42"))
                .thenReturn(Optional.of(new UserIdentity(user(7, "alice", "old@example.org"), "github", "42")));
        assertThat(service.signIn(code(GITHUB), VERIFIER).getId()).isEqualTo(7);
        verify(users, never()).save(any());
    }

    @Test
    void neverJoinsAnExistingAccountSilently() {
        when(users.existsByEmailIgnoreCase("alice@example.org")).thenReturn(true);
        String code = code(GITHUB);
        assertThatThrownBy(() -> service.signIn(code, VERIFIER)).isInstanceOf(LinkRequiredException.class);
        verify(users, never()).save(any());
        verify(identities, never()).save(any());
    }

    @Test
    void linksAfterPasswordSignIn() {
        when(users.existsByEmailIgnoreCase("alice@example.org")).thenReturn(true);
        when(users.findByUsername("alice")).thenReturn(Optional.of(user(7, "alice", "Alice@Example.org")));
        String code = code(GITHUB);
        assertThatThrownBy(() -> service.signIn(code, VERIFIER)).isInstanceOf(LinkRequiredException.class);

        service.link(code, VERIFIER, "alice");

        verify(identities).save(any());
        assertThatThrownBy(() -> service.link(code, VERIFIER, "alice")).isInstanceOf(InvalidCodeException.class);
    }

    @Test
    void refusesToLinkAnAccountWithAnotherEmail() {
        when(users.findByUsername("mallory")).thenReturn(Optional.of(user(8, "mallory", "mallory@example.org")));
        assertThatThrownBy(() -> service.link(code(GITHUB), VERIFIER, "mallory")).isInstanceOf(LinkRefusedException.class);
        verify(identities, never()).save(any());
    }

    @Test
    void refusesToMoveAnIdentityToAnotherAccount() {
        when(users.findByUsername("alice")).thenReturn(Optional.of(user(7, "alice", "alice@example.org")));
        when(identities.findByProviderAndSubject("github", "42"))
                .thenReturn(Optional.of(new UserIdentity(user(9, "other", "x@example.org"), "github", "42")));
        assertThatThrownBy(() -> service.link(code(GITHUB), VERIFIER, "alice")).isInstanceOf(LinkRefusedException.class);
    }

    @Test
    void aCodeWorksOnce() {
        String code = code(GITHUB);
        service.signIn(code, VERIFIER);
        assertThatThrownBy(() -> service.signIn(code, VERIFIER)).isInstanceOf(InvalidCodeException.class);
    }

    @Test
    void aCodeIsUselessInAnotherBrowser() {
        assertThatThrownBy(() -> service.signIn(code(GITHUB), "other-verifier")).isInstanceOf(InvalidCodeException.class);
        verify(users, never()).save(any());
    }

    @Test
    void aCodeExpires() {
        Instant start = Instant.parse("2026-01-01T00:00:00Z");
        Clock clock = mock(Clock.class);
        when(clock.instant()).thenReturn(start);
        when(clock.getZone()).thenReturn(ZoneOffset.UTC);
        PendingSignIns expiring = new PendingSignIns(clock);
        String code = expiring.create(GITHUB, PendingSignIns.challengeOf(VERIFIER));
        assertThat(expiring.find(code, VERIFIER)).isPresent();

        when(clock.instant()).thenReturn(start.plus(PendingSignIns.LIFETIME).plusSeconds(1));
        assertThat(expiring.find(code, VERIFIER)).isEmpty();
        assertThat(expiring.consume(code, VERIFIER)).isEmpty();
    }

    @Test
    void refusesAnUnverifiedEmail() {
        ExternalIdentity unverified = new ExternalIdentity("github", "43", null, "bob");
        assertThatThrownBy(() -> service.signIn(code(unverified), VERIFIER)).isInstanceOf(InvalidCodeException.class);
    }
}
