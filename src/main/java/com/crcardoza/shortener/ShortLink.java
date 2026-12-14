package com.crcardoza.shortener;

import java.time.Instant;

public record ShortLink(String code, String url, Instant createdAt, Instant expiresAt, long clicks) {
    public boolean isExpired(Instant now) {
        return expiresAt != null && !expiresAt.isAfter(now);
    }
}
