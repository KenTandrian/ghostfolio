# Model Context Protocol (MCP)

Ghostfolio includes an experimental **[Model Context Protocol (MCP)](https://modelcontextprotocol.io)** server at `/mcp` so AI clients can inspect holdings, performance, accounts, and optionally import activities or update cash balances.

## Prerequisites & Host Validation

1. Set `ENABLE_FEATURE_MCP=true`.
2. Set `ROOT_URL` to the public URL of your instance (e.g., `https://portfolio.example.com`).
3. Create an access grant of type **MCP** under **My Ghostfolio → Access** and copy the generated token (see [Access, Sharing & View Modes](/auth/access-and-sharing)).

::: warning Strict `Host` & `Origin` Enforcement
The `/mcp` endpoint **only accepts requests matching the hostname of `ROOT_URL`** (and browser requests whose `Origin` matches that hostname). If Ghostfolio runs behind a reverse proxy or Ingress, ensure the proxy forwards the original `Host` header.
:::

## Connecting a Client

Send MCP requests to `${ROOT_URL}/mcp` with the access token as a Bearer token:

```http
POST https://portfolio.example.com/mcp
Authorization: Bearer <MCP_ACCESS_TOKEN>
```

### Permission Tiers

Access grants control both which tools are callable and whether monetary figures are redacted:

| Access Permission              | Read Portfolio / Accounts / Activities | Monetary Values Included          | Import Activities & Update Balances |
| ------------------------------ | -------------------------------------- | --------------------------------- | ----------------------------------- |
| **Restricted view**            | Yes                                    | No (percentages/allocations only) | No                                  |
| **View**                       | Yes                                    | Yes                               | No                                  |
| **Restricted view and manage** | Yes                                    | No                                | Yes                                 |
| **View and manage**            | Yes                                    | Yes                               | Yes                                 |

## Available MCP Tools

| Tool                     | Scope             | Behavior & Notes                                                                                                                                                                                                                     |
| ------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `get-accounts`           | `account:read`    | `balance` is always full cash balance; `valueInBaseCurrency` excludes cash if filtered by holding or non-`LIQUIDITY` asset class.                                                                                                    |
| `get-activities`         | `activity:read`   | Returned newest-first, capped at `100` per call (`MCP_MAX_ACTIVITIES`); paginate via `skip` or filter parameters.                                                                                                                    |
| `get-performance`        | `portfolio:read`  | Uses user’s performance calculation type (default ROAI, total return with dividends). Excludes accounts/activities marked excluded from analysis.                                                                                    |
| `get-portfolio`          | `portfolio:read`  | Returns current holdings table; monetary columns omitted under Restricted view.                                                                                                                                                      |
| `get-watchlist`          | `watchlist:read`  | Includes 50-day / 200-day trend (`UNKNOWN` if insufficient market data) and % change from all-time high.                                                                                                                             |
| `search-asset-profiles`  | `activity:create` | Call this before `import-activities` unless `symbol`, `dataSource`, and `currency` are already known verbatim.                                                                                                                       |
| `import-activities`      | `activity:create` | Skips activities that already exist in the portfolio, **but two identical activities in the same call are both imported**. Partial failures do **not** roll back earlier items in the same call—re-fetch activities before retrying. |
| `update-account-balance` | `account:update`  | Sets cash balance at a given date (replaces existing entry on that date). **Future dates are rejected.**                                                                                                                             |

## Experimental OAuth 2.1 Support

When `ENABLE_FEATURE_MCP_OAUTH=true`, Ghostfolio exposes [OAuth 2.1](https://oauth.net/2.1/) discovery and token endpoints for MCP clients:

- `GET /.well-known/oauth-protected-resource/mcp` — Protected resource metadata
- `GET /.well-known/oauth-authorization-server` — Authorization server metadata
- `POST /api/v1/oauth/token` — Supports `grant_type=authorization_code` (with [PKCE](https://oauth.net/2/pkce/)) and `grant_type=refresh_token` (with refresh token rotation), returning `Cache-Control: no-store` on both success and error responses.
