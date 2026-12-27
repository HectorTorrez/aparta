ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_subject TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

UPDATE users SET email_verified_at = created_at
WHERE provider = 'apple' AND email_verified_at IS NULL;

UPDATE users SET email_verified_at = resets.used_at
FROM (
  SELECT user_id, MIN(used_at) AS used_at
  FROM password_resets
  WHERE used_at IS NOT NULL
  GROUP BY user_id
) resets
WHERE users.id = resets.user_id AND users.email_verified_at IS NULL;

ALTER TABLE refresh_tokens ADD COLUMN IF NOT EXISTS family_id UUID NOT NULL DEFAULT gen_random_uuid();
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family ON refresh_tokens(family_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires ON refresh_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_password_resets_expires ON password_resets(expires_at);

CREATE INDEX IF NOT EXISTS idx_reservations_user_phone ON reservations(user_id, phone);
CREATE INDEX IF NOT EXISTS idx_payments_user_created ON payments(user_id, created_at ASC);
DROP INDEX IF EXISTS idx_reservation_public_links_lookup;

CREATE TABLE IF NOT EXISTS uploads (
  filename TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_uploads_user ON uploads(user_id);

INSERT INTO uploads (filename, user_id, created_at)
SELECT DISTINCT ON (filename) filename, user_id, created_at
FROM (
  SELECT SUBSTRING(uri FROM '/uploads/([a-f0-9]{32}\.(?:jpg|png|webp))$') AS filename,
         products.user_id, products.created_at
  FROM products, UNNEST(ARRAY_APPEND(products.images, products.image)) AS uri
  UNION ALL
  SELECT SUBSTRING(logo_url FROM '/uploads/([a-f0-9]{32}\.(?:jpg|png|webp))$'),
         user_id, updated_at
  FROM store_brands
) referenced
WHERE filename IS NOT NULL
ORDER BY filename, created_at
ON CONFLICT DO NOTHING;
