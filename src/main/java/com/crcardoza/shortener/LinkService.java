package com.crcardoza.shortener;

import java.net.URI;
import java.net.URISyntaxException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class LinkService {
    private static final Pattern ALIAS = Pattern.compile("[A-Za-z0-9_-]{3,32}");
    private static final String ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private final LinkRepository repository;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public LinkService(LinkRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    public ShortLink create(String url, String alias, Instant expiresAt) {
        String target = validateUrl(url);
        String requestedAlias = normalizeAlias(alias);
        Instant now = clock.instant();
        validateExpiration(expiresAt, now);
        for (int attempt = 0; attempt < 8; attempt++) {
            String code = requestedAlias == null ? generateCode() : requestedAlias;
            ShortLink link = new ShortLink(code, target, now, expiresAt, 0);
            try {
                repository.insert(link);
                return link;
            } catch (DuplicateKeyException conflict) {
                if (requestedAlias != null) {
                    throw new LinkException(HttpStatus.CONFLICT, "ALIAS_TAKEN", "That alias is already in use.");
                }
            }
        }
        throw new LinkException(HttpStatus.SERVICE_UNAVAILABLE, "CODE_UNAVAILABLE", "Could not allocate a link. Please retry.");
    }

    public ShortLink get(String code) {
        return repository.findByCode(code).orElseThrow(() ->
                new LinkException(HttpStatus.NOT_FOUND, "LINK_NOT_FOUND", "The link does not exist."));
    }

    public List<ShortLink> list() {
        return repository.findRecent();
    }

    public String resolve(String code) {
        ShortLink link = get(code);
        Instant now = clock.instant();
        if (link.isExpired(now) || repository.recordClick(code, now) == 0) {
            throw new LinkException(HttpStatus.GONE, "LINK_EXPIRED", "This link has expired.");
        }
        return link.url();
    }

    private String validateUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank() || rawUrl.length() > 2048) {
            throw new LinkException(HttpStatus.BAD_REQUEST, "INVALID_URL", "Provide an HTTP or HTTPS URL up to 2048 characters.");
        }
        String value = rawUrl.strip();
        try {
            URI uri = new URI(value);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if ((!scheme.equals("http") && !scheme.equals("https")) || uri.getHost() == null
                    || uri.getHost().isBlank() || uri.getRawUserInfo() != null
                    || (uri.getPort() != -1 && (uri.getPort() < 1 || uri.getPort() > 65535))) {
                throw new URISyntaxException(value, "Unsupported web address");
            }
            String asciiUrl = uri.toASCIIString();
            if (asciiUrl.length() > 2048) {
                throw new URISyntaxException(value, "Encoded URL exceeds storage limit");
            }
            return asciiUrl;
        } catch (URISyntaxException invalid) {
            throw new LinkException(HttpStatus.BAD_REQUEST, "INVALID_URL", "Use a complete HTTP or HTTPS URL without embedded credentials.");
        }
    }

    private void validateExpiration(Instant expiration, Instant now) {
        if (expiration == null) {
            return;
        }
        if (!expiration.isAfter(now)) {
            throw new LinkException(HttpStatus.BAD_REQUEST, "INVALID_EXPIRATION", "Expiration must be in the future.");
        }
        try {
            expiration.atOffset(ZoneOffset.UTC);
        } catch (DateTimeException outsideRange) {
            throw new LinkException(HttpStatus.BAD_REQUEST, "INVALID_EXPIRATION", "Expiration is outside the supported date range.");
        }
    }

    private String normalizeAlias(String alias) {
        if (alias == null || alias.isBlank()) {
            return null;
        }
        String value = alias.strip();
        if (!ALIAS.matcher(value).matches()) {
            throw new LinkException(HttpStatus.BAD_REQUEST, "INVALID_ALIAS", "Alias must have 3–32 letters, numbers, underscores, or hyphens.");
        }
        return value;
    }

    private String generateCode() {
        StringBuilder result = new StringBuilder(8);
        for (int index = 0; index < 8; index++) {
            result.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return result.toString();
    }
}
