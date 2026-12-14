package com.crcardoza.shortener;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class LinkController {
    private final LinkService service;
    private final Clock clock;
    private final String baseUrl;

    public LinkController(LinkService service, Clock clock, @Value("${app.base-url}") String baseUrl) {
        this.service = service;
        this.clock = clock;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
    }

    @PostMapping("/api/links")
    public ResponseEntity<LinkResponse> create(@Valid @RequestBody CreateLinkRequest request) {
        ShortLink link = service.create(request.url(), request.alias(), request.expiresAt());
        return ResponseEntity.created(URI.create("/api/links/" + link.code())).body(response(link));
    }

    @GetMapping("/api/links")
    public List<LinkResponse> list() {
        return service.list().stream().map(this::response).toList();
    }

    @GetMapping("/api/links/{code}")
    public LinkResponse stats(@PathVariable String code) {
        return response(service.get(code));
    }

    @GetMapping("/s/{code}")
    public ResponseEntity<Void> redirect(@PathVariable String code) {
        return ResponseEntity.status(HttpStatus.FOUND)
                .header("Cache-Control", "no-store")
                .location(URI.create(service.resolve(code))).build();
    }

    private LinkResponse response(ShortLink link) {
        return new LinkResponse(link.code(), link.url(), baseUrl + "/s/" + link.code(),
                link.createdAt(), link.expiresAt(), link.clicks(), link.isExpired(clock.instant()));
    }

    public record CreateLinkRequest(@NotBlank @Size(max = 2048) String url, @Size(max = 32) String alias,
                                    Instant expiresAt) { }

    public record LinkResponse(String code, String url, String shortUrl, Instant createdAt, Instant expiresAt,
                               long clicks, boolean expired) { }
}
