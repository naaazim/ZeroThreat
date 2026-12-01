package com.zerothreat.security.oauth;

/**
 * What a provider says about the person who signed in.
 *
 * @param email null unless the provider has verified it
 */
public record ExternalIdentity(String provider, String subject, String email, String suggestedUsername) {
}
