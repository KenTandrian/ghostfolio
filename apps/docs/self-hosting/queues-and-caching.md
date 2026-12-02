# Queues, Cron & Caching

Ghostfolio relies on **[Redis](https://redis.io)** for response caching, rate limiting, and **[Bull](https://optimalbits.github.io/bull/)** background job queues, paired with **[NestJS Schedule](https://docs.nestjs.com/techniques/task-scheduling)** for recurring jobs.

## Background Queues

Heavy or external-I/O tasks are offloaded to Bull background queues:

| Queue                    | Responsibility                                                                                                  | Concurrency Env Var (Default)                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Data Gathering**       | Fetches asset profiles and historical market data from configured providers                                     | `PROCESSOR_GATHER_ASSET_PROFILE_CONCURRENCY` (`1`) / `PROCESSOR_GATHER_HISTORICAL_MARKET_DATA_CONCURRENCY` (`1`) |
| **Portfolio Snapshot**   | Computes historical portfolio valuation snapshots                                                               | `PROCESSOR_PORTFOLIO_SNAPSHOT_COMPUTATION_CONCURRENCY` (`1`)                                                     |
| **Statistics Gathering** | Aggregates Ghostfolio project metadata (Docker Hub, GitHub, Better Stack) when `ENABLE_FEATURE_STATISTICS=true` | `PROCESSOR_GATHER_STATISTICS_CONCURRENCY` (`1`)                                                                  |

### Queue Rate Limits, Retries & Priorities

- **Data Gathering Queue:** Rate-limited to **`1` job per `3` seconds** grouped by `dataSource`. Jobs (`GATHER_ASSET_PROFILE`, `GATHER_HISTORICAL_MARKET_DATA`) run with `6` attempts, exponential backoff starting at `1` minute (total ~57 minutes), a `5`-minute job timeout, a `12`-hour cooldown, and 3 priority tiers (`HIGH`, `MEDIUM`, `LOW`). If a provider signals a delisted asset, Ghostfolio marks the asset profile `isActive: false` and discards the job without retrying.
- **Portfolio Snapshot Queue:** Runs with `3` attempts and a Bull `lockDuration` controlled by `PROCESSOR_PORTFOLIO_SNAPSHOT_COMPUTATION_TIMEOUT` (default **`30000` ms / 30 seconds**). `PROCESSOR_PORTFOLIO_SNAPSHOT_COMPUTATION_REMOVE_ON_FAIL` defaults to `true` so failed jobs are pruned from Redis rather than accumulating.
- **Statistics Gathering Queue:** Runs 4 jobs (`DOCKER_HUB_PULLS`, `GITHUB_CONTRIBUTORS`, `GITHUB_STARGAZERS`, `UPTIME`) with `6` attempts and `1`-minute exponential backoff. Only mounted in Bull Board when `ENABLE_FEATURE_STATISTICS=true`.

### Inspecting Queues (Bull Board)

Ghostfolio mounts **[Bull Board](https://github.com/felixmosh/bull-board)** at:

```text
/admin/queues
```

Access requires a valid Admin JWT (via `Authorization: Bearer` header or `bull_board_token` cookie) with `accessAdminControl` permission. In the client UI, the Bull Board link is gated behind Admin + `isExperimentalFeatures`.

Use it to inspect waiting/active/failed jobs, retry stalled market-data fetches, or diagnose slow portfolio snapshot computations.

## Scheduled Cron Jobs

When `ENABLE_FEATURE_CRON=true` (the default), Ghostfolio runs the following scheduled jobs. On multi-replica deployments, set `ENABLE_FEATURE_CRON=false` on secondary pods to avoid duplicate enqueues.

| Schedule                       | Task                                                                      | Gate                                                  |
| ------------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------- |
| Every hour (at startup minute) | Gathers hourly and recent (7-day) market data                             | `IS_DATA_GATHERING_ENABLED` property (default `true`) |
| Every hour (on the hour)       | Enqueues project statistics gathering jobs                                | `ENABLE_FEATURE_STATISTICS=true`                      |
| Every Sunday at 12:00          | Low-priority refresh of stale active asset profiles (**`> 60 days`** old) | `IS_DATA_GATHERING_ENABLED` property                  |
| Daily at 17:00                 | Tweets Fear & Greed Index (Cloud/Twitter bot)                             | `ENABLE_FEATURE_SUBSCRIPTION=true`                    |
| Daily at 00:00                 | Resets user analytics counters                                            | `ENABLE_FEATURE_SUBSCRIPTION=true`                    |

## Redis Caching & Rate Limiting

- **`CACHE_QUOTES_TTL`** controls how long live quotes are cached in Redis (default: `60000` ms / 1 minute).
- **`CACHE_TTL`** controls the general Redis cache TTL. It defaults to **`1`** (`1` ms — effectively disabled), whereas **`0` means infinite** (`CACHE_TTL_INFINITE`). Do not set `CACHE_TTL=0` if you intend to disable caching.
- **Stale-While-Revalidate Portfolio Snapshots:** Computed snapshots are stored in Redis with infinite TTL (`0`) alongside an embedded `expiration = now + CACHE_QUOTES_TTL`. Reads after soft expiration immediately return the cached snapshot while enqueueing a `LOW`-priority background refresh; cache misses enqueue a `HIGH`-priority job and wait.
- **Rate Limiting (`ENABLE_FEATURE_RATE_LIMITING=true`):** Uses Redis-backed throttling (default `10 req / 1 min` on auth/OAuth/subscription routes, `5 req / 1 hr` on signup, `25 req / 1 week` on AI activities). The throttler **fails open** if Redis is temporarily unreachable so transient Redis errors do not lock users out.
- **TLS:** Enable `REDIS_TLS=true` when connecting to managed Redis services (e.g., Upstash, GCP Memorystore with transit encryption).
