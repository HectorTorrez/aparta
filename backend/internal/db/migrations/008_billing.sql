CREATE TABLE IF NOT EXISTS subscriptions (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    pro_until TIMESTAMPTZ NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('trial', 'paid')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS billing_checkouts (
    id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cycle TEXT NOT NULL CHECK (cycle IN ('monthly', 'annual')),
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
    provider_link_id BIGINT NOT NULL,
    transaction_id TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    paid_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_billing_checkouts_user ON billing_checkouts(user_id);

CREATE TABLE IF NOT EXISTS store_brands (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    logo_url TEXT NOT NULL DEFAULT '',
    color TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
