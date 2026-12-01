-- External accounts (Google, GitHub) linked to a local user
CREATE TABLE user_identities (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    provider VARCHAR(20) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_identity_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uq_identity_provider_subject UNIQUE (provider, subject)
);

CREATE INDEX idx_identity_user_id ON user_identities(user_id);

COMMENT ON TABLE user_identities IS 'External accounts linked to a local user';
