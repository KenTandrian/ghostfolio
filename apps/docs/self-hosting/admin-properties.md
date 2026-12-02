# Admin Properties (Runtime Config)

In addition to startup [Environment Variables](/self-hosting/configuration), Ghostfolio stores operational settings in the PostgreSQL `Property` table (editable via Admin Control → Settings or `PUT /api/v1/admin/settings/:key`).

::: tip Caching & Restart Behavior

- Properties are cached **in-memory for 1 minute** per API instance. In multi-replica deployments, updates made on one pod take up to 60 seconds to propagate to other pods.
- Most properties take effect without a restart, **except** `DATA_SOURCE_MAPPING` and `CUSTOM_CRYPTOCURRENCIES`, which are loaded once at startup and require an API restart.

:::

## Operational, Access & Quota Properties

| Property Key                                         | Type      | Effect                                                                                                                                         |
| ---------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `IS_USER_SIGNUP_ENABLED`                             | `boolean` | Set to `false` to disable new user registration after creating your admin account.                                                             |
| `IS_DATA_GATHERING_ENABLED`                          | `boolean` | Set to `false` to pause scheduled hourly and weekly market-data cron jobs.                                                                     |
| `IS_READ_ONLY_MODE`                                  | `boolean` | Activates read-only mode when `ENABLE_FEATURE_READ_ONLY_MODE=true` is set. Enabling it also automatically sets `IS_USER_SIGNUP_ENABLED=false`. |
| `SYSTEM_MESSAGE`                                     | `object`  | Displays a global banner message in the UI (requires `ENABLE_FEATURE_SYSTEM_MESSAGE=true`).                                                    |
| `MAX_DAILY_REQUESTS`                                 | `number`  | Per-user daily API request cap for non-Premium users (tracked via Redis).                                                                      |
| `DEMO_USER_ID`                                       | `string`  | User ID exposed as the demo account via `/api/v1/info`.                                                                                        |
| `DEMO_ACCOUNT_ID`                                    | `string`  | Default account ID used by demo user workflows.                                                                                                |
| `DATA_SOURCES_GHOSTFOLIO_DATA_PROVIDER_MAX_REQUESTS` | `number`  | Daily request quota for consumers calling this instance's Ghostfolio Data Provider API.                                                        |

## Market Data & Networking Properties

| Property Key              | Type                     | Effect                                                                                                                                                                  |
| ------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `API_KEY_GHOSTFOLIO`      | `string`                 | API key for consuming the hosted Ghostfolio Data Provider (`GHOSTFOLIO` data source). Setting this automatically registers `GHOSTFOLIO`.                                |
| `CURRENCIES`              | `string[]`               | Custom list of active currencies managed by the instance. Updating via Admin API immediately re-initializes exchange rate loading (no restart).                         |
| `BENCHMARKS`              | `object[]`               | Configures benchmark symbols (`[{ symbolProfileId, enableSharing? }]`) available for portfolio comparison (see [Benchmarks & X-Ray](/market-data/benchmarks-and-xray)). |
| `DATA_SOURCE_MAPPING`     | `Record<string, string>` | Maps one data provider to another (e.g., `{"YAHOO": "GHOSTFOLIO"}`). **Requires API restart** after changes.                                                            |
| `CUSTOM_CRYPTOCURRENCIES` | `Record<string, string>` | Object map of additional cryptocurrency tickers beyond built-in defaults. **Requires API restart** after changes.                                                       |
| `PROXY_ROUTES`            | `object[]`               | Routes matching outbound HTTP requests through configured proxies.                                                                                                      |
| `WEB_FETCH_ROUTES`        | `object[]`               | Routes matching outbound HTTP requests through OpenRouter web-fetch (see [Ghostfolio AI](/integrations/ai)).                                                            |

## Statistics Properties

When `ENABLE_FEATURE_STATISTICS=true`, background jobs populate project metrics exposed via `/api/v1/info`:

- `BETTER_UPTIME_MONITOR_ID` — Better Stack monitor ID used alongside `API_KEY_BETTER_UPTIME` to fetch uptime SLA.
- `DOCKER_HUB_PULLS`, `GITHUB_CONTRIBUTORS`, `GITHUB_STARGAZERS`, and `UPTIME` — Populated automatically by scheduled statistics jobs.
- `SLACK_COMMUNITY_USERS` — Optional manually stored metric also exposed via `/api/v1/info`.

## AI Properties

See [Ghostfolio AI (OpenRouter)](/integrations/ai) for `API_KEY_OPENROUTER`, `OPENROUTER_MODEL`, `OPENROUTER_MODEL_AGENT`, `OPENROUTER_MODEL_VISION`, `OPENROUTER_MODEL_WEB_FETCH`, and `OPENROUTER_ENGINE_WEB_FETCH`.
