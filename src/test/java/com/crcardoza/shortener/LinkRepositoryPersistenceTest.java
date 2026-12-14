package com.crcardoza.shortener;

import static org.junit.jupiter.api.Assertions.*;

import java.nio.file.Path;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

class LinkRepositoryPersistenceTest {
    @Test
    void fileDatabaseRetainsLinksAcrossConnectionReopen(@TempDir Path directory) {
        String url = "jdbc:h2:file:" + directory.resolve("persisted-links").toAbsolutePath();
        DriverManagerDataSource firstSource = new DriverManagerDataSource(url, "sa", "");
        new ResourceDatabasePopulator(new ClassPathResource("schema.sql")).execute(firstSource);
        LinkRepository firstRepository = new LinkRepository(new JdbcTemplate(firstSource));
        Instant created = Instant.parse("2026-12-14T12:00:00Z");
        firstRepository.insert(new ShortLink("persist", "https://example.com", created, null, 0));
        firstRepository.recordClick("persist", created);

        DriverManagerDataSource reopenedSource = new DriverManagerDataSource(url, "sa", "");
        new ResourceDatabasePopulator(new ClassPathResource("schema.sql")).execute(reopenedSource);
        LinkRepository reopenedRepository = new LinkRepository(new JdbcTemplate(reopenedSource));
        ShortLink restored = reopenedRepository.findByCode("persist").orElseThrow();
        assertEquals("https://example.com", restored.url());
        assertEquals(created, restored.createdAt());
        assertEquals(1, restored.clicks());
        assertNull(restored.expiresAt());
    }
}
