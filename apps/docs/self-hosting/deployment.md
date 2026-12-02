# Deployment & Probes

Ghostfolio ships as a single container image serving the NestJS API, the Angular client, and these docs. On startup, the container entrypoint runs `npx prisma migrate deploy` followed by `npx prisma db seed` before launching the Node.js server.

## Docker Compose

Copy `.env.example` to `.env`, populate `ACCESS_TOKEN_SALT`, `JWT_SECRET_KEY`, and [PostgreSQL](https://www.postgresql.org)/[Redis](https://redis.io) credentials, then start the stack with [Docker Compose](https://docs.docker.com/compose/):

```bash
# Run pre-built image
docker compose -f docker/docker-compose.yml up -d

# Or build from source
docker compose -f docker/docker-compose.build.yml build
docker compose -f docker/docker-compose.build.yml up -d
```

The **first user** registered via _Get Started_ is automatically granted the `ADMIN` role.

### Container Hardening & Graceful Shutdown

- The official image is based on `node:22-slim`, runs as the non-root `node` user, and listens on `${PORT:-3333}`.
- The default Compose setup enables `init: true`, `stop_grace_period: 1m`, `cap_drop: [ALL]`, and `security_opt: [no-new-privileges:true]`, alongside PostgreSQL `15-alpine` and Redis `8-alpine` (with `--requirepass`).
- On `SIGINT` or `SIGTERM`, the API drains active HTTP requests and Bull queue jobs and disconnects Prisma before exiting.

### Upgrading

```bash
docker compose -f docker/docker-compose.yml pull
docker compose -f docker/docker-compose.yml up -d
```

[Prisma](https://www.prisma.io) schema migrations (`npx prisma migrate deploy`) and idempotent system-tag seeding (`npx prisma db seed`) run automatically on container startup.

::: tip Connection Poolers (PgBouncer / Cloud SQL)
If `DATABASE_URL` points to a connection pooler like [PgBouncer](https://www.pgbouncer.org), set `DIRECT_URL` to the direct PostgreSQL connection string. Prisma CLI migrations and seeding use `DIRECT_URL` (falling back to `DATABASE_URL` if unset).
:::

## Health Endpoints & Orchestrator Probes

Ghostfolio exposes unauthenticated probes for orchestrators as well as diagnostic health checks:

| Endpoint                                   | Auth Required      | Checks                                   | Recommended Use                         |
| ------------------------------------------ | ------------------ | ---------------------------------------- | --------------------------------------- |
| `GET /api/v1/health`                       | No                 | PostgreSQL + Redis (5s timeout)          | `readinessProbe` / Docker `healthcheck` |
| `GET /api/v1/health/liveness`              | No                 | Process responsiveness only              | `livenessProbe` and `startupProbe`      |
| `GET /api/v1/health/data-provider/:source` | No                 | Connectivity to a specific data provider | Provider diagnostics                    |
| `GET /api/v1/health/data-enhancer/:name`   | No                 | Connectivity to a specific data enhancer | Enhancer diagnostics                    |
| `GET /api/v1/health/ai`                    | Admin Bearer token | OpenRouter AI connectivity (30s timeout) | AI integration diagnostics              |

::: warning Important Probe Timeouts

- The Redis check in `/api/v1/health` can take up to **5 seconds**. Always set `timeoutSeconds: 5` (or higher) on readiness probes.
- Do **not** point `livenessProbe` at `/api/v1/health`—a transient PostgreSQL or Redis blip would trigger unnecessary container restarts.
- Because Prisma migrations run before the HTTP server binds, configure a `startupProbe` against `/api/v1/health/liveness` with enough budget for long migrations.
  :::

## Reverse Proxy Configuration

When running behind Nginx, Traefik, Caddy, or a GKE Ingress:

1. **Set `TRUST_PROXY`** (Express [`trust proxy`](https://expressjs.com/en/guide/behind-proxies.html) setting, e.g., `1` for a single reverse proxy) so rate limiting (`ENABLE_FEATURE_RATE_LIMITING`) resolves the real client IP instead of the proxy IP.
2. **Set `ROOT_URL`** to your public origin (e.g., `https://portfolio.example.com`). This is used for OIDC/Google callbacks, WebAuthn (`rpID` and `expectedOrigin`), external links, and strict `Host`/`Origin` verification on `/mcp`.
3. **Preserve the `Host` header** when proxying `/mcp`.
4. **Enable gzip/brotli compression at the proxy**—the NestJS API does not bundle HTTP compression middleware.
5. **Set HSTS at the proxy**—self-hosted `ENABLE_FEATURE_SECURITY_HEADERS` intentionally omits `Strict-Transport-Security` so plain HTTP setups continue to work.
6. **Allow up to 10 MB request bodies** if users import large JSON/CSV activity files or upload files to AI import (`POST /api/v1/ai/activities`).
