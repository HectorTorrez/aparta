CREATE TABLE IF NOT EXISTS products (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Otros',
  price NUMERIC(12, 2) NOT NULL CHECK (price > 0),
  image TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 1 CHECK (stock >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_products_user_created ON products(user_id, created_at ASC);

CREATE TABLE IF NOT EXISTS reservations (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  client TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  date TEXT NOT NULL,
  due TEXT NOT NULL DEFAULT '',
  delivered BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_reservations_user_created ON reservations(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT NOT NULL,
  user_id UUID NOT NULL,
  reservation_id TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  date TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, reservation_id, id),
  FOREIGN KEY (user_id, reservation_id) REFERENCES reservations(user_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_payments_reservation ON payments(user_id, reservation_id, created_at ASC);
