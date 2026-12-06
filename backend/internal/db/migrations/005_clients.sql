CREATE TABLE IF NOT EXISTS clients (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL CHECK (phone <> ''),
  created_at_date TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, id),
  UNIQUE (user_id, phone)
);

CREATE INDEX IF NOT EXISTS idx_clients_user_created ON clients(user_id, created_at ASC);

INSERT INTO clients (id, user_id, name, phone, created_at_date)
SELECT DISTINCT ON (user_id, phone)
  'c-' || phone,
  user_id,
  TRIM(REGEXP_REPLACE(client, '\s+', ' ', 'g')),
  phone,
  MIN(date) OVER (PARTITION BY user_id, phone)
FROM reservations
WHERE phone <> ''
ORDER BY user_id, phone, created_at DESC
ON CONFLICT DO NOTHING;
