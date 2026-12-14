package com.crcardoza.shortener;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class LinkRepository {
    private final JdbcTemplate jdbc;

    public LinkRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void insert(ShortLink link) {
        jdbc.update("INSERT INTO short_links(code, target_url, created_at, expires_at, click_count) VALUES (?, ?, ?, ?, 0)",
                link.code(), link.url(), utc(link.createdAt()), utc(link.expiresAt()));
    }

    public Optional<ShortLink> findByCode(String code) {
        return jdbc.query("SELECT * FROM short_links WHERE code = ?", this::mapRow, code).stream().findFirst();
    }

    public List<ShortLink> findRecent() {
        return jdbc.query("SELECT * FROM short_links ORDER BY created_at DESC, code LIMIT 100", this::mapRow);
    }

    public int recordClick(String code, Instant now) {
        return jdbc.update("UPDATE short_links SET click_count = click_count + 1 WHERE code = ? AND (expires_at IS NULL OR expires_at > ?)",
                code, utc(now));
    }

    private ShortLink mapRow(ResultSet row, int rowNumber) throws SQLException {
        OffsetDateTime expiration = row.getObject("expires_at", OffsetDateTime.class);
        return new ShortLink(row.getString("code"), row.getString("target_url"),
                row.getObject("created_at", OffsetDateTime.class).toInstant(),
                expiration == null ? null : expiration.toInstant(), row.getLong("click_count"));
    }

    private OffsetDateTime utc(Instant value) {
        return value == null ? null : value.atOffset(ZoneOffset.UTC);
    }
}
