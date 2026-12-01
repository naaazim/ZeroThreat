package com.zerothreat.controller;

import com.zerothreat.dto.OAuthCodeDTO;
import com.zerothreat.security.oauth.OAuthAccountService;
import com.zerothreat.security.oauth.OAuthProperties;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth/oauth")
public class OAuthController {

    private final OAuthAccountService accountService;
    private final OAuthProperties properties;

    public OAuthController(OAuthAccountService accountService, OAuthProperties properties) {
        this.accountService = accountService;
        this.properties = properties;
    }

    /** Providers that can be used, so that the others are not offered */
    @GetMapping("/providers")
    public List<String> providers() {
        return properties.configuredProviders();
    }

    /** Trades the one-time code received after the provider for a session token */
    @PostMapping("/exchange")
    public ResponseEntity<?> exchange(@Valid @RequestBody OAuthCodeDTO request) {
        try {
            return ResponseEntity.ok(accountService.signIn(request.getCode(), request.getVerifier()));
        } catch (OAuthAccountService.LinkRequiredException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "link_required", "provider", e.getProvider()));
        } catch (OAuthAccountService.InvalidCodeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "invalid_code"));
        }
    }

    /** Links the external account to the signed-in user (requires a session token) */
    @PostMapping("/link")
    public ResponseEntity<?> link(@Valid @RequestBody OAuthCodeDTO request, Principal principal) {
        try {
            accountService.link(request.getCode(), request.getVerifier(), principal.getName());
            return ResponseEntity.noContent().build();
        } catch (OAuthAccountService.LinkRefusedException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "link_refused"));
        } catch (OAuthAccountService.InvalidCodeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "invalid_code"));
        }
    }
}
