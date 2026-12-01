package com.zerothreat.security.oauth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.savedrequest.NullRequestCache;

import java.io.IOException;

/**
 * Sign-in with Google and GitHub. Only these URLs use a session, for the few seconds spent
 * at the provider. The rest of the API stays stateless (SecurityConfig).
 */
@Configuration
public class OAuthSecurityConfig {

    private static final Logger logger = LoggerFactory.getLogger(OAuthSecurityConfig.class);
    private static final String AUTHORIZATION_PATH = "/oauth2/authorization";
    private static final String CHALLENGE = "zerothreat.oauth.challenge";

    private final OAuthProperties properties;
    private final PendingSignIns pendingSignIns;

    public OAuthSecurityConfig(OAuthProperties properties, PendingSignIns pendingSignIns) {
        this.properties = properties;
        this.pendingSignIns = pendingSignIns;
    }

    @Bean
    public ClientRegistrationRepository clientRegistrationRepository() {
        return properties::registration;
    }

    @Bean
    @Order(1)
    public SecurityFilterChain oauthFilterChain(HttpSecurity http, ClientRegistrationRepository registrations)
            throws Exception {
        http
                .securityMatcher(AUTHORIZATION_PATH + "/*", "/login/oauth2/code/*")
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .requestCache(cache -> cache.requestCache(new NullRequestCache()))
                .oauth2Login(login -> login
                        .loginPage(properties.getFrontendUrl() + "/login")
                        .authorizedClientRepository(new DiscardingAuthorizedClientRepository())
                        .authorizationEndpoint(endpoint -> endpoint
                                .authorizationRequestResolver(authorizationRequestResolver(registrations)))
                        .userInfoEndpoint(endpoint -> endpoint
                                .userService(new GithubUserService(properties.getGithubApiUrl())))
                        .successHandler((request, response, authentication) -> onSuccess(request, response, authentication))
                        .failureHandler((request, response, exception) -> {
                            logger.warn("OAuth sign-in failed: {}", exception.getMessage());
                            closeSession(request);
                            boolean refused = "access_denied".equals(request.getParameter("error"));
                            response.sendRedirect(loginUrl(refused ? "refused" : "error"));
                        }));
        return http.build();
    }

    /**
     * Requires the challenge sent by the browser and keeps it for the return from the provider.
     */
    private OAuth2AuthorizationRequestResolver authorizationRequestResolver(ClientRegistrationRepository registrations) {
        DefaultOAuth2AuthorizationRequestResolver delegate =
                new DefaultOAuth2AuthorizationRequestResolver(registrations, AUTHORIZATION_PATH);
        delegate.setAuthorizationRequestCustomizer(OAuth2AuthorizationRequestCustomizers.withPkce());

        return new OAuth2AuthorizationRequestResolver() {
            @Override
            public OAuth2AuthorizationRequest resolve(HttpServletRequest request) {
                String path = request.getServletPath();
                if (!path.startsWith(AUTHORIZATION_PATH + "/")) {
                    return null;
                }
                return resolve(request, path.substring(AUTHORIZATION_PATH.length() + 1));
            }

            @Override
            public OAuth2AuthorizationRequest resolve(HttpServletRequest request, String registrationId) {
                String challenge = request.getParameter("challenge");
                if (challenge == null || !challenge.matches("[A-Za-z0-9_-]{43}")
                        || properties.registration(registrationId) == null) {
                    return null;
                }
                OAuth2AuthorizationRequest resolved = delegate.resolve(request, registrationId);
                request.getSession().setAttribute(CHALLENGE, challenge);
                return resolved;
            }
        };
    }

    private void onSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication)
            throws IOException {
        HttpSession session = request.getSession(false);
        String challenge = session == null ? null : (String) session.getAttribute(CHALLENGE);
        closeSession(request);

        ExternalIdentity identity = identityOf((OAuth2AuthenticationToken) authentication);
        if (challenge == null) {
            response.sendRedirect(loginUrl("error"));
        } else if (identity.email() == null) {
            response.sendRedirect(loginUrl("unverified"));
        } else {
            String code = pendingSignIns.create(identity, challenge);
            response.sendRedirect(properties.getFrontendUrl() + "/oauth/callback?code=" + code);
        }
    }

    static ExternalIdentity identityOf(OAuth2AuthenticationToken token) {
        String provider = token.getAuthorizedClientRegistrationId();
        OAuth2User user = token.getPrincipal();
        if (user instanceof OidcUser oidc) {
            String email = Boolean.TRUE.equals(oidc.getEmailVerified()) ? oidc.getEmail() : null;
            return new ExternalIdentity(provider, oidc.getSubject(), email, null);
        }
        return new ExternalIdentity(provider, user.getName(),
                user.getAttribute(GithubUserService.VERIFIED_EMAIL), user.getAttribute("login"));
    }

    private String loginUrl(String outcome) {
        return properties.getFrontendUrl() + "/login?oauth=" + outcome;
    }

    private static void closeSession(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    /** The provider's access token is only needed to read the profile: it is never kept. */
    private static class DiscardingAuthorizedClientRepository implements OAuth2AuthorizedClientRepository {
        @Override
        public <T extends OAuth2AuthorizedClient> T loadAuthorizedClient(String id, Authentication principal,
                HttpServletRequest request) {
            return null;
        }

        @Override
        public void saveAuthorizedClient(OAuth2AuthorizedClient client, Authentication principal,
                HttpServletRequest request, HttpServletResponse response) {
            // Nothing to keep
        }

        @Override
        public void removeAuthorizedClient(String id, Authentication principal, HttpServletRequest request,
                HttpServletResponse response) {
            // Nothing kept
        }
    }
}
