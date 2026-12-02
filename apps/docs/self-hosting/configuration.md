# Environment Variables

All startup environment variables are validated when the API boots. For settings that can be changed at runtime without restarting, see [Admin Properties](/self-hosting/admin-properties).

## Core, Database & Redis

| Variable                                  | Type                    | Default                         | Notes                                                                                                                |
| ----------------------------------------- | ----------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `HOST`                                    | `host`                  | `0.0.0.0`                       | Network interface to bind.                                                                                           |
| `PORT`                                    | `port`                  | `3333`                          | HTTP port to listen on.                                                                                              |
| `DATABASE_URL`                            | `url`                   | _(required)_                    | PostgreSQL connection string used by the API runtime.                                                                |
| `DIRECT_URL`                              | `url`                   | `DATABASE_URL`                  | Direct PostgreSQL connection string used by Prisma CLI migrations and seeding (recommended behind PgBouncer).        |
| `REDIS_HOST`                              | `string`                | `localhost`                     | Redis server hostname.                                                                                               |
| `REDIS_PORT`                              | `port`                  | `6379`                          | Redis server port.                                                                                                   |
| `REDIS_PASSWORD`                          | `string`                | `""`                            | Redis authentication password.                                                                                       |
| `REDIS_DB`                                | `number`                | `0`                             | Redis database index.                                                                                                |
| `REDIS_TLS`                               | `boolean`               | `false`                         | Enables TLS when connecting to managed Redis services.                                                               |
| `ACCESS_TOKEN_SALT`                       | `string`                | _(required)_                    | Salt for hashing security tokens. Changing this invalidates existing tokens.                                         |
| `JWT_SECRET_KEY`                          | `string`                | _(required)_                    | Signing key for JWT sessions.                                                                                        |
| `ROOT_URL`                                | `url`                   | `http://0.0.0.0:3333`           | Public URL (`https://0.0.0.0:4200` in dev). Used for OAuth/OIDC callbacks, WebAuthn `rpID`, and MCP `Host`/`Origin`. |
| `TRUST_PROXY`                             | `bool \| num \| string` | `""`                            | Express `trust proxy` value (e.g. `1` behind one reverse proxy) for accurate client IPs in rate limiting.            |
| `REQUEST_TIMEOUT`                         | `number` (ms)           | `3000`                          | Upstream HTTP timeout for market data providers.                                                                     |
| `HTTP_PROXY` / `HTTPS_PROXY` / `NO_PROXY` | `string`                | `""`                            | Respected globally for outbound HTTP requests via `undici`.                                                          |
| `LOG_LEVELS`                              | `string[]` (JSON)       | `["error","log","warn"]` (prod) | NestJS log levels. Including `"debug"` or `"verbose"` also enables Prisma SQL query logging to stdout.               |
| `APP_VERSION`                             | `string`                | _(build version)_               | Optional version string override reported by `/api/v1/info`.                                                         |

## Feature Flags

| Variable                                   | Default | Behavior                                                                                                                           |
| ------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `ENABLE_FEATURE_AUTH_TOKEN`                | `true`  | Shows security-token login in the UI. Note: disabling this does **not** block direct `POST /api/v1/auth/anonymous` API calls.      |
| `ENABLE_FEATURE_AUTH_GOOGLE`               | `false` | Enables Google OAuth 2.0 login (requires `GOOGLE_CLIENT_ID` and `GOOGLE_SECRET`).                                                  |
| `ENABLE_FEATURE_AUTH_OIDC`                 | `false` | Enables OpenID Connect login (requires `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `OIDC_ISSUER`).                                     |
| `ENABLE_FEATURE_CRON`                      | `true`  | Enables scheduled background jobs. Set to `false` on read-only replicas or secondary API pods.                                     |
| `ENABLE_FEATURE_FEAR_AND_GREED_INDEX`      | `false` | Enables the Fear & Greed Index feature (uses `DATA_SOURCE_FEAR_AND_GREED_INDEX_STOCKS`).                                           |
| `ENABLE_FEATURE_GATHER_NEW_EXCHANGE_RATES` | `true`  | Automatically fetches new FX rates when new currencies appear.                                                                     |
| `ENABLE_FEATURE_MCP`                       | `false` | Enables the experimental MCP server at `/mcp`.                                                                                     |
| `ENABLE_FEATURE_MCP_OAUTH`                 | `false` | Enables experimental OAuth 2.1 metadata & token flow for MCP clients.                                                              |
| `ENABLE_FEATURE_RATE_LIMITING`             | `false` | Enables Redis-backed request throttling (set `TRUST_PROXY` behind a proxy; fails open if Redis is unreachable).                    |
| `ENABLE_FEATURE_READ_ONLY_MODE`            | `false` | Enables the read-only mode capability and admin toggle. Writes are only blocked when runtime `IS_READ_ONLY_MODE=true` is also set. |
| `ENABLE_FEATURE_SECURITY_HEADERS`          | `false` | Enables Helmet security headers (automatically active when `ENABLE_FEATURE_SUBSCRIPTION=true`).                                    |
| `ENABLE_FEATURE_STATISTICS`                | `false` | Enables background gathering of Ghostfolio project metadata (Docker Hub pulls, GitHub stars/contributors, Better Stack uptime).    |
| `ENABLE_FEATURE_SUBSCRIPTION`              | `false` | Enables subscription tiers (`Basic` / `Premium`) and Stripe billing features. Leave `false` for standard self-hosting.             |
| `ENABLE_FEATURE_SYSTEM_MESSAGE`            | `false` | Enables displaying the global banner stored in the `SYSTEM_MESSAGE` admin property.                                                |

## Authentication Providers

| Variable                 | Type              | Default                        | Notes                                                                                  |
| ------------------------ | ----------------- | ------------------------------ | -------------------------------------------------------------------------------------- |
| `GOOGLE_CLIENT_ID`       | `string`          | `dummyClientId`                | Google OAuth 2.0 client ID (when `ENABLE_FEATURE_AUTH_GOOGLE=true`).                   |
| `GOOGLE_SECRET`          | `string`          | `dummySecret`                  | Google OAuth 2.0 client secret.                                                        |
| `OIDC_CLIENT_ID`         | `string`          | _(required when OIDC enabled)_ | OpenID Connect client ID.                                                              |
| `OIDC_CLIENT_SECRET`     | `string`          | _(required when OIDC enabled)_ | OpenID Connect client secret.                                                          |
| `OIDC_ISSUER`            | `url`             | _(required when OIDC enabled)_ | Issuer URL for OIDC discovery.                                                         |
| `OIDC_SCOPE`             | `string[]` (JSON) | `["openid"]`                   | Scopes requested during OIDC login.                                                    |
| `OIDC_AUTHORIZATION_URL` | `string`          | `""`                           | Optional override for discovered authorization endpoint.                               |
| `OIDC_CALLBACK_URL`      | `string`          | `""`                           | Optional override for callback URL (defaults to `${ROOT_URL}/api/auth/oidc/callback`). |
| `OIDC_TOKEN_URL`         | `string`          | `""`                           | Optional override for discovered token endpoint.                                       |
| `OIDC_USER_INFO_URL`     | `string`          | `""`                           | Optional override for discovered userinfo endpoint.                                    |

## Data Providers, API Keys & Limits

| Variable                                  | Type              | Default                          | Notes                                                                                                                                                                                                              |
| ----------------------------------------- | ----------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DATA_SOURCES`                            | `string[]` (JSON) | `["COINGECKO","MANUAL","YAHOO"]` | Active data sources. Add `"ALPHA_VANTAGE"`, `"EOD_HISTORICAL_DATA"`, `"FINANCIAL_MODELING_PREP"`, `"GOOGLE_SHEETS"`, or `"RAPID_API"`. (`"GHOSTFOLIO"` is enabled automatically when `API_KEY_GHOSTFOLIO` is set.) |
| `DATA_SOURCE_EXCHANGE_RATES`              | `string`          | `YAHOO`                          | Data provider used for historical FX rates.                                                                                                                                                                        |
| `DATA_SOURCE_IMPORT`                      | `string`          | `YAHOO`                          | Default data source when importing activities without an explicit provider.                                                                                                                                        |
| `DATA_SOURCE_FEAR_AND_GREED_INDEX_STOCKS` | `string`          | `MANUAL`                         | Data provider for the Stocks Fear & Greed Index (e.g., `RAPID_API`).                                                                                                                                               |
| `DATA_SOURCES_GHOSTFOLIO_DATA_PROVIDER`   | `string[]` (JSON) | `[]`                             | Upstream providers exposed when acting as a Ghostfolio Data Provider server.                                                                                                                                       |
| `API_KEY_ALPHA_VANTAGE`                   | `string`          | `""`                             | API key for Alpha Vantage.                                                                                                                                                                                         |
| `API_KEY_BETTER_UPTIME`                   | `string`          | `""`                             | API key for Better Stack uptime SLA gathering (used with `ENABLE_FEATURE_STATISTICS=true`).                                                                                                                        |
| `API_KEY_COINGECKO_DEMO`                  | `string`          | `""`                             | CoinGecko Demo API key.                                                                                                                                                                                            |
| `API_KEY_COINGECKO_PRO`                   | `string`          | `""`                             | CoinGecko Pro API key.                                                                                                                                                                                             |
| `API_KEY_EOD_HISTORICAL_DATA`             | `string`          | `""`                             | API key for EODHD.                                                                                                                                                                                                 |
| `API_KEY_FINANCIAL_MODELING_PREP`         | `string`          | `""`                             | API key for Financial Modeling Prep.                                                                                                                                                                               |
| `API_KEY_OPEN_FIGI`                       | `string`          | `""`                             | Optional OpenFIGI API key (anonymous requests work with lower rate limits).                                                                                                                                        |
| `API_KEY_RAPID_API`                       | `string`          | `""`                             | API key for RapidAPI (Fear & Greed Index for Stocks).                                                                                                                                                              |
| `GOOGLE_SHEETS_ACCOUNT`                   | `string`          | `""`                             | Service account email for the Google Sheets data provider.                                                                                                                                                         |
| `GOOGLE_SHEETS_ID`                        | `string`          | `""`                             | Spreadsheet ID for the Google Sheets data provider.                                                                                                                                                                |
| `GOOGLE_SHEETS_PRIVATE_KEY`               | `string`          | `""`                             | Service account private key for the Google Sheets data provider.                                                                                                                                                   |
| `MAX_ACTIVITIES_TO_IMPORT`                | `number`          | `MAX_SAFE_INTEGER`               | Caps how many activities can be imported in a single request.                                                                                                                                                      |
| `MAX_CHART_ITEMS`                         | `number`          | `365`                            | Maximum data points returned for chart series.                                                                                                                                                                     |

## Caching & Queue Tuning

| Variable                                                  | Type          | Default        | Notes                                                                                                                |
| --------------------------------------------------------- | ------------- | -------------- | -------------------------------------------------------------------------------------------------------------------- |
| `CACHE_TTL`                                               | `number` (ms) | `1` (no cache) | General Redis cache TTL. `1` disables caching (`CACHE_TTL_NO_CACHE`); **`0` means infinite** (`CACHE_TTL_INFINITE`). |
| `CACHE_QUOTES_TTL`                                        | `number` (ms) | `60000` (1m)   | TTL for live quote lookups and soft-expiration window for portfolio snapshots.                                       |
| `PROCESSOR_GATHER_ASSET_PROFILE_CONCURRENCY`              | `number`      | `1`            | Parallel jobs for asset profile gathering.                                                                           |
| `PROCESSOR_GATHER_HISTORICAL_MARKET_DATA_CONCURRENCY`     | `number`      | `1`            | Parallel jobs for historical price fetching.                                                                         |
| `PROCESSOR_GATHER_STATISTICS_CONCURRENCY`                 | `number`      | `1`            | Parallel jobs for statistics gathering.                                                                              |
| `PROCESSOR_PORTFOLIO_SNAPSHOT_COMPUTATION_CONCURRENCY`    | `number`      | `1`            | Parallel jobs for portfolio snapshot calculation.                                                                    |
| `PROCESSOR_PORTFOLIO_SNAPSHOT_COMPUTATION_TIMEOUT`        | `number` (ms) | `30000` (30s)  | Bull `lockDuration` window before an active portfolio snapshot job is considered stalled.                            |
| `PROCESSOR_PORTFOLIO_SNAPSHOT_COMPUTATION_REMOVE_ON_FAIL` | `boolean`     | `true`         | Automatically cleans up failed snapshot jobs from Redis to prevent stale job buildup.                                |
