-- Profile: displayed name, photo, and what is needed to change a password safely
ALTER TABLE users ADD COLUMN display_name VARCHAR(60);

-- False for accounts created through Google or GitHub: nobody knows their password
ALTER TABLE users ADD COLUMN password_set BOOLEAN NOT NULL DEFAULT TRUE;

-- Session tokens issued before this moment (epoch seconds) are refused
ALTER TABLE users ADD COLUMN tokens_valid_from BIGINT NOT NULL DEFAULT 0;

-- An account created by a provider gets its identity in the same transaction
UPDATE users u SET password_set = FALSE
FROM user_identities i
WHERE i.user_id = u.id AND i.created_at BETWEEN u.created_at - INTERVAL '5 seconds' AND u.created_at + INTERVAL '5 seconds';

-- Kept apart from users so that the image is only read when needed
CREATE TABLE user_photos (
    user_id BIGINT PRIMARY KEY,
    image BYTEA NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_photo_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
