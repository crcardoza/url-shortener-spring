CREATE TABLE IF NOT EXISTS short_links (
    code VARCHAR(32) PRIMARY KEY,
    target_url VARCHAR(2048) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE,
    click_count BIGINT NOT NULL DEFAULT 0 CHECK (click_count >= 0)
);
CREATE INDEX IF NOT EXISTS idx_short_links_created ON short_links(created_at DESC);
