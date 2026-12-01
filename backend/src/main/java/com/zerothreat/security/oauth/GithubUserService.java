package com.zerothreat.security.oauth;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * GitHub's profile email is optional and not guaranteed to be verified:
 * the verified primary address has to be asked for separately.
 */
class GithubUserService extends DefaultOAuth2UserService {

    static final String VERIFIED_EMAIL = "zerothreat_verified_email";

    private final String emailsUrl;
    private final RestTemplate restTemplate;

    GithubUserService(String apiUrl) {
        this.emailsUrl = apiUrl + "/user/emails";
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(10_000);
        requestFactory.setReadTimeout(15_000);
        this.restTemplate = new RestTemplate(requestFactory);
    }

    @Override
    public OAuth2User loadUser(OAuth2UserRequest request) throws OAuth2AuthenticationException {
        OAuth2User user = super.loadUser(request);
        Map<String, Object> attributes = new HashMap<>(user.getAttributes());
        attributes.remove(VERIFIED_EMAIL);
        String email = verifiedEmail(request.getAccessToken().getTokenValue());
        if (email != null) {
            attributes.put(VERIFIED_EMAIL, email);
        }
        return new DefaultOAuth2User(user.getAuthorities(), attributes, "id");
    }

    private String verifiedEmail(String accessToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        try {
            List<Map<String, Object>> emails = restTemplate.exchange(emailsUrl, HttpMethod.GET,
                    new HttpEntity<>(headers), new ParameterizedTypeReference<List<Map<String, Object>>>() {
                    }).getBody();
            return emails == null ? null : emails.stream()
                    .filter(e -> Boolean.TRUE.equals(e.get("primary")) && Boolean.TRUE.equals(e.get("verified")))
                    .map(e -> (String) e.get("email"))
                    .findFirst()
                    .orElse(null);
        } catch (RestClientException e) {
            throw new OAuth2AuthenticationException(new OAuth2Error("github_emails"), "Could not read GitHub emails", e);
        }
    }
}
