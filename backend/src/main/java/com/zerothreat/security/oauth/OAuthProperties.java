package com.zerothreat.security.oauth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Providers are optional: one without both keys is simply not offered.
 */
@Component
public class OAuthProperties {

    private static final String REDIRECT_URI = "{baseUrl}/login/oauth2/code/{registrationId}";

    private final String githubApiUrl;
    private final String frontendUrl;
    private final Map<String, ClientRegistration> registrations = new LinkedHashMap<>();

    public OAuthProperties(
            @Value("${app.frontend-url:http://localhost:3000}") String frontendUrl,
            @Value("${oauth.google.client-id:}") String googleId,
            @Value("${oauth.google.client-secret:}") String googleSecret,
            @Value("${oauth.github.client-id:}") String githubId,
            @Value("${oauth.github.client-secret:}") String githubSecret,
            // Can point to a GitHub Enterprise server
            @Value("${oauth.github.url:https://github.com}") String githubUrl,
            @Value("${oauth.github.api-url:https://api.github.com}") String githubApiUrl) {
        this.frontendUrl = frontendUrl;
        this.githubApiUrl = githubApiUrl;

        if (!googleId.isBlank() && !googleSecret.isBlank()) {
            registrations.put("google", CommonOAuth2Provider.GOOGLE.getBuilder("google")
                    .clientId(googleId.trim())
                    .clientSecret(googleSecret.trim())
                    .scope("openid", "email", "profile")
                    .redirectUri(REDIRECT_URI)
                    .build());
        }
        if (!githubId.isBlank() && !githubSecret.isBlank()) {
            registrations.put("github", CommonOAuth2Provider.GITHUB.getBuilder("github")
                    .clientId(githubId.trim())
                    .clientSecret(githubSecret.trim())
                    .scope("read:user", "user:email")
                    .redirectUri(REDIRECT_URI)
                    .authorizationUri(githubUrl + "/login/oauth/authorize")
                    .tokenUri(githubUrl + "/login/oauth/access_token")
                    .userInfoUri(githubApiUrl + "/user")
                    .build());
        }
    }

    public ClientRegistration registration(String id) {
        return registrations.get(id);
    }

    public List<String> configuredProviders() {
        return List.copyOf(registrations.keySet());
    }

    public String getGithubApiUrl() {
        return githubApiUrl;
    }

    public String getFrontendUrl() {
        return frontendUrl;
    }
}
