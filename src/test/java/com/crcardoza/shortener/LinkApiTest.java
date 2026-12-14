package com.crcardoza.shortener;

import static org.junit.jupiter.api.Assertions.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:h2:mem:shortener-test;DB_CLOSE_DELAY=-1",
        "server.address=127.0.0.1"})
class LinkApiTest {
    @LocalServerPort int port;
    @Autowired JdbcTemplate jdbc;
    @Autowired MutableClock clock;
    private final HttpClient client = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();
    private final JsonMapper json = JsonMapper.builder().build();

    @BeforeEach
    void reset() {
        jdbc.update("DELETE FROM short_links");
        clock.now = Instant.parse("2026-12-14T12:00:00Z");
    }

    @Test
    void createRedirectAndInspectStatistics() throws Exception {
        HttpResponse<String> created = post(Map.of("url", "https://example.com/docs?q=java", "alias", "docs"));
        assertEquals(201, created.statusCode());
        JsonNode body = json.readTree(created.body());
        assertEquals("docs", body.path("code").asString());
        assertEquals(0, body.path("clicks").asLong());
        assertEquals("/api/links/docs", created.headers().firstValue("location").orElseThrow());
        HttpResponse<String> redirect = get("/s/docs");
        assertEquals(302, redirect.statusCode());
        assertEquals("https://example.com/docs?q=java", redirect.headers().firstValue("location").orElseThrow());
        assertEquals("no-store", redirect.headers().firstValue("cache-control").orElseThrow());
        assertEquals(1, json.readTree(get("/api/links/docs").body()).path("clicks").asLong());
        assertEquals(1, json.readTree(get("/api/links").body()).size());
    }

    @Test
    void generatedCodesAndBlankAliasesWork() throws Exception {
        JsonNode first = json.readTree(post(Map.of("url", "https://example.com", "alias", " ")).body());
        JsonNode second = json.readTree(post(Map.of("url", "https://example.com")).body());
        assertTrue(first.path("code").asString().matches("[A-Za-z0-9]{8}"));
        assertNotEquals(first.path("code").asString(), second.path("code").asString());
    }

    @Test
    void duplicateAliasesReturnConflictAndKeepOriginal() throws Exception {
        assertEquals(201, post(Map.of("url", "https://example.com/first", "alias", "shared")).statusCode());
        HttpResponse<String> duplicate = post(Map.of("url", "https://example.com/second", "alias", "shared"));
        assertEquals(409, duplicate.statusCode());
        assertEquals("ALIAS_TAKEN", json.readTree(duplicate.body()).path("code").asString());
        assertEquals("https://example.com/first", get("/s/shared").headers().firstValue("location").orElseThrow());
    }

    @Test
    void expirationStopsRedirectsWithoutCountingThem() throws Exception {
        assertEquals(201, post(Map.of("url", "https://example.com", "alias", "timed",
                "expiresAt", "2026-12-14T13:00:00Z")).statusCode());
        assertEquals(302, get("/s/timed").statusCode());
        clock.now = Instant.parse("2026-12-14T13:00:00Z");
        HttpResponse<String> expired = get("/s/timed");
        assertEquals(410, expired.statusCode());
        assertEquals("LINK_EXPIRED", json.readTree(expired.body()).path("code").asString());
        JsonNode stats = json.readTree(get("/api/links/timed").body());
        assertTrue(stats.path("expired").asBoolean());
        assertEquals(1, stats.path("clicks").asLong());
    }

    @Test
    void rejectsUnsafeMalformedAndOversizedInput() throws Exception {
        for (String target : List.of("javascript:alert(1)", "ftp://example.com/file", "example.com", "https://user:pass@example.com", "https://example.com:70000")) {
            assertEquals(400, post(Map.of("url", target)).statusCode(), target);
        }
        assertEquals(400, post(Map.of("url", "https://example.com/" + "a".repeat(2048))).statusCode());
        assertEquals(400, post(Map.of("url", "https://example.com/" + "é".repeat(1000))).statusCode());
        assertEquals(400, post(Map.of("url", "https://example.com", "alias", "a/b")).statusCode());
        assertEquals(400, post(Map.of("url", "https://example.com", "expiresAt", "2026-12-14T12:00:00Z")).statusCode());
        assertEquals(400, post(Map.of("url", "https://example.com", "expiresAt", "yesterday")).statusCode());
        assertEquals(400, post(Map.of("url", "https://example.com", "expiresAt", "+1000000000-12-31T23:59:59.999999999Z")).statusCode());
        assertEquals(400, rawPost("{broken").statusCode());
        assertEquals(400, rawPost("{}").statusCode());
    }

    @Test
    void missingLinksReturnNotFound() throws Exception {
        assertEquals(404, get("/s/unknown").statusCode());
        assertEquals(404, get("/api/links/unknown").statusCode());
    }

    @Test
    void parallelRequestsDoNotLoseClickCounts() throws Exception {
        post(Map.of("url", "https://example.com", "alias", "parallel"));
        List<CompletableFuture<HttpResponse<String>>> requests = IntStream.range(0, 30)
                .mapToObj(index -> client.sendAsync(HttpRequest.newBuilder(uri("/s/parallel")).GET().build(), HttpResponse.BodyHandlers.ofString()))
                .toList();
        CompletableFuture.allOf(requests.toArray(CompletableFuture[]::new)).join();
        for (CompletableFuture<HttpResponse<String>> request : requests) {
            assertEquals(302, request.join().statusCode());
        }
        assertEquals(30, json.readTree(get("/api/links/parallel").body()).path("clicks").asLong());
    }

    @Test
    void homePageIsAvailable() throws Exception {
        HttpResponse<String> page = get("/");
        assertEquals(200, page.statusCode());
        assertTrue(page.body().contains("LinkPocket"));
    }

    private HttpResponse<String> post(Map<String, String> payload) throws Exception {
        return rawPost(json.writeValueAsString(payload));
    }

    private HttpResponse<String> rawPost(String payload) throws Exception {
        return client.send(HttpRequest.newBuilder(uri("/api/links")).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload)).build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> get(String path) throws Exception {
        return client.send(HttpRequest.newBuilder(uri(path)).GET().build(), HttpResponse.BodyHandlers.ofString());
    }

    private URI uri(String path) {
        return URI.create("http://127.0.0.1:" + port + path);
    }

    @TestConfiguration
    static class ClockConfiguration {
        @Bean @Primary MutableClock mutableClock() { return new MutableClock(); }
    }

    static class MutableClock extends Clock {
        volatile Instant now = Instant.parse("2026-12-14T12:00:00Z");
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }
}
