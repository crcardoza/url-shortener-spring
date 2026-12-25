# LinkPocket · URL Shortener

**[Try LinkPocket live ↗](https://links.carlosrcardoza.uk/)** · [View portfolio](https://carlosrcardoza.uk/)

Switch between **Español** and **English** without losing your current form or links.

En la demo, elige **Crear enlace corto** y ábrelo en el mismo navegador. El enlace es temporal y solo funciona dentro de tu sesión.

Create short links with custom aliases, expiration dates and click counts using Java 21, Spring Boot 4.2.0, Spring JDBC and H2.

Keep the prefilled GitHub URL and select **Create short link**. Open the new link, then return to the library and select **Refresh** to see the click count increase.

The live demo accepts only the listed destinations. Links work in the browser session that created them for up to 30 minutes. The local version below accepts other HTTP and HTTPS destinations.

## Local application features

- Create an eight-character generated code or a custom, case-sensitive alias.
- Redirect through `GET /s/{code}` using HTTP 302 and `Cache-Control: no-store`.
- Optional UTC expiration; expired links return `410 Gone` without incrementing statistics.
- Inspect a link or browse the latest 100 links, including click counts and expiration state.
- Responsive UI with creation, local-time expiration input, filtering, copying, and refresh.
- Durable H2 file database. Tests use a separate, disposable in-memory database.
- Eight HTTP integration tests, including 30 concurrent redirects without lost click counts, plus a file-database persistence test.

## Requirements

- JDK 21 or newer.
- Maven 3.6.3 or newer.

## Run

```powershell
git clone https://github.com/crcardoza/url-shortener-spring.git
Set-Location url-shortener-spring
mvn test
mvn spring-boot:run
```

Open **http://localhost:8082**. The server binds to `127.0.0.1` by default. Stop it with Ctrl+C.

Stop a running instance before rebuilding its jar, especially on Windows, then build a runnable jar:

```powershell
mvn package
java -jar target/url-shortener-spring-1.0.0.jar
```

The local database is stored under `data/`, which is excluded from Git. Keep that folder between restarts to retain links. H2's file mode supports this single application instance; multiple processes should not share this database file.

## API

| Method | Endpoint | Result |
| --- | --- | --- |
| POST | `/api/links` | Create a link; `201 Created` with `Location: /api/links/{code}`. |
| GET | `/api/links` | Most recent 100 links, newest first. |
| GET | `/api/links/{code}` | Statistics and expiration state; expired links remain inspectable. |
| GET | `/s/{code}` | `302 Found` to the destination and one recorded click. |

Example in PowerShell:

```powershell
$payload = @{ url = 'https://example.com/docs'; alias = 'my-docs' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://localhost:8082/api/links' -ContentType 'application/json' -Body $payload
Invoke-RestMethod -Uri 'http://localhost:8082/api/links/my-docs'
```

An expiration can be supplied as an ISO-8601 timestamp such as `2027-12-31T23:59:00Z`. It must be in the future at creation. The browser form translates a user's local datetime into UTC.

Input rules:

- Destination: a complete HTTP/HTTPS URL, maximum 2048 characters both before and after ASCII encoding, without embedded credentials. The server does not fetch or inspect the destination.
- Alias: optional; 3–32 ASCII letters, digits, underscores, or hyphens. Blank means generate a code.
- `400`: invalid URL, alias, expiration, fields, or JSON.
- `404`: unknown code.
- `409`: custom alias is already taken.
- `410`: redirect requested for an expired link.
- `503`: generated-code allocation exhausted its bounded collision retries.

Errors have `code`, `message`, `timestamp`, and `fields`. All comparisons of expiration instants happen on the server using an injectable UTC clock.

## Configuration

`APP_BASE_URL` controls the short URL shown in API responses. For a different local port:

```powershell
$env:APP_BASE_URL = 'http://localhost:9092'
mvn spring-boot:run '-Dspring-boot.run.arguments=--server.port=9092'
```

Changing `server.port` alone does not change generated absolute URLs; set the base URL too.

## Architecture

`LinkController → LinkService → LinkRepository → H2`

Business validation is centralized in the service. JDBC statements use bound parameters. The database primary key arbitrates alias collisions. Clicks use `click_count = click_count + 1` in a single SQL update, avoiding an in-memory read-modify-write counter.

## Scope

The local version runs in a single workspace with no accounts or authentication. Anyone who can reach the application can create and inspect links. It does not provide public-service abuse controls, moderation, rate limits, account isolation, destination reputation checks, analytics beyond successful redirect counts, or a distributed database deployment. The default loopback binding is intentional.

The UI's summary covers the latest 100 listed links, not an all-time aggregate over a larger database. A successful HTTP redirect request is a click; that does not prove that a person loaded the final page. No real user data is included.

Code was developed with AI assistance and verified with automated HTTP tests. Detailed personal study manuals are kept outside this repository.

## CI

GitHub Actions runs `mvn verify` on pushes and pull requests with Temurin Java 21.
