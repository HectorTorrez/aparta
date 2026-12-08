CREATE TABLE IF NOT EXISTS reservation_public_links (
    token TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reservation_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, reservation_id)
);

CREATE INDEX IF NOT EXISTS idx_reservation_public_links_lookup
    ON reservation_public_links (user_id, reservation_id);
