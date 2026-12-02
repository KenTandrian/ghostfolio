# Model Context Protocol (MCP)

Ghostfolio includes an experimental **[Model Context Protocol (MCP)](https://modelcontextprotocol.io)** server at `/mcp` so AI clients can inspect holdings, performance, and accounts, and optionally import activities or update cash balances.

## Server Prerequisites

1. Set `ENABLE_FEATURE_MCP=true`.
2. Set `ROOT_URL` to the public URL of your instance (e.g., `https://portfolio.example.com`).
3. _(Optional)_ Set `ENABLE_FEATURE_MCP_OAUTH=true` to enable browser-based [OAuth 2.1](https://oauth.net/2.1/) sign-in for MCP clients (requires `ROOT_URL` to use `https://`, except `localhost` / `127.0.0.1`).

::: warning Strict `Host` & `Origin` Enforcement
The `/mcp` endpoint **only accepts requests matching the hostname of `ROOT_URL`** (and browser requests whose `Origin` matches that hostname). If Ghostfolio runs behind a reverse proxy or Ingress, ensure the proxy forwards the original `Host` header.
:::

## Authentication

First, enable **Experimental Features** in **My Ghostfolio → Settings** (required to create `MCP` grants and approve OAuth 2.1 consent). All MCP clients connect to `${ROOT_URL}/mcp` using one of two authentication methods:

| Method                         | Best For                                                               | Requires Manual Grant?  |
| ------------------------------ | ---------------------------------------------------------------------- | ----------------------- |
| **OAuth 2.1** _(experimental)_ | Interactive MCP clients that support OAuth 2.1 discovery & PKCE        | No (created on consent) |
| **Static Bearer Token**        | CLI tools, scripts, non-OAuth MCP clients, or plain-HTTP LAN instances | Yes                     |

### Option A: OAuth 2.1 (Experimental)

When `ENABLE_FEATURE_MCP_OAUTH=true` is enabled on the server:

1. Point your MCP client at `${ROOT_URL}/mcp`.
2. The client discovers Ghostfolio’s OAuth 2.1 metadata and opens the `/oauth/authorize` consent screen (unauthenticated users are redirected through sign-in and back to consent).
3. Choose the permission tier and expiration date (defaults to 1 month) and approve the request. Ghostfolio automatically creates a linked `MCP` access grant with OAuth client metadata (visible and revocable anytime under **My Ghostfolio → Access**).

### Option B: Static Bearer Token

1. Create an access grant of type **MCP** under **My Ghostfolio → Access** and copy the generated token (see [Access, Sharing & View Modes](/auth/access-and-sharing)).
2. Configure your MCP client to send the token as a Bearer header:

```http
POST https://portfolio.example.com/mcp
Authorization: Bearer <MCP_ACCESS_TOKEN>
```

Static access tokens remain supported even when `ENABLE_FEATURE_MCP_OAUTH=true`.

## Permission Tiers

Both OAuth 2.1 grants and static MCP tokens use the same four permission tiers to control which tools are callable and whether monetary figures are redacted:

| Access Permission              | Read Portfolio / Accounts / Activities | Monetary Values & Scratchpad      | Import Activities & Update Balances |
| ------------------------------ | -------------------------------------- | --------------------------------- | ----------------------------------- |
| **Restricted view**            | Yes                                    | No (percentages/allocations only) | No                                  |
| **View**                       | Yes                                    | Yes                               | No                                  |
| **Restricted view and manage** | Yes                                    | No                                | Yes                                 |
| **View and manage**            | Yes                                    | Yes                               | Yes                                 |

## Available MCP Tools

| Tool                     | Scope             | Behavior & Notes                                                                                                                                                                                                                     |
| ------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `get-accounts`           | `account:read`    | `balance` is always full cash balance; `valueInBaseCurrency` excludes cash if filtered by holding or non-`LIQUIDITY` asset class.                                                                                                    |
| `get-activities`         | `activity:read`   | Returned newest-first, capped at `100` per call; paginate via `skip` or filter parameters.                                                                                                                                           |
| `get-performance`        | `portfolio:read`  | Uses user’s performance calculation type (default ROAI, total return with dividends). Excludes accounts/activities marked excluded from analysis.                                                                                    |
| `get-portfolio`          | `portfolio:read`  | Returns current holdings table; monetary columns omitted under Restricted view.                                                                                                                                                      |
| `get-scratchpad`         | `scratchpad:read` | Returns the user’s free-text scratchpad (excluded from Restricted view because notes may contain monetary figures).                                                                                                                  |
| `get-watchlist`          | `watchlist:read`  | Includes 50-day / 200-day trend (`UNKNOWN` if insufficient market data) and % change from all-time high.                                                                                                                             |
| `search-asset-profiles`  | `activity:create` | Call this before `import-activities` unless `symbol`, `dataSource`, and `currency` are already known verbatim.                                                                                                                       |
| `import-activities`      | `activity:create` | Skips activities that already exist in the portfolio, **but two identical activities in the same call are both imported**. Partial failures do **not** roll back earlier items in the same call—re-fetch activities before retrying. |
| `update-account-balance` | `account:update`  | Sets cash balance at a given date (replaces existing entry on that date). **Future dates are rejected.**                                                                                                                             |

## OAuth 2.1 Technical Reference

When `ENABLE_FEATURE_MCP=true`, `ENABLE_FEATURE_MCP_OAUTH=true`, and `ROOT_URL` uses `https://` (or `localhost` / `127.0.0.1`), Ghostfolio exposes the following endpoints:

- `GET /.well-known/oauth-protected-resource/mcp` — Protected resource metadata
- `GET /.well-known/oauth-authorization-server` — Authorization server metadata
- `POST /api/v1/oauth/authorize/preview` — Authenticated endpoint backing `/oauth/authorize`; validates `client_id`, `redirect_uri`, `response_type=code`, [PKCE](https://oauth.net/2/pkce/) `S256`, and optional `resource` (blocked during impersonation)
- `POST /api/v1/oauth/authorize/consent` — Authenticated consent endpoint; re-validates the full request, handles approval/denial (`approved`, `scopes`, `expiresAt`), issues a single-use authorization code on approval, and returns the redirect URL (blocked during impersonation)
- `POST /api/v1/oauth/token` — Supports `grant_type=authorization_code` (with PKCE) and `grant_type=refresh_token` (with refresh token rotation), returning `Cache-Control: no-store` on both success and error responses

### Token Storage, Replay Revocation & Clickjacking Protection

- **Access tokens:** Short-lived opaque tokens (`1` hour, capped by the access grant’s expiration) stored as SHA-256 hashes in Redis.
- **Refresh tokens:** Issued when the client requests `refresh_token` and stored as SHA-256 hashes in PostgreSQL (on the `MCP` access grant) so sessions survive Redis restarts until the grant expires or is revoked.
- **Automatic replay revocation:** Replaying a previously exchanged authorization code, or replaying a rotated refresh token past a `5`-second grace period, automatically revokes the associated `MCP` access grant and returns `invalid_grant`.
- **Clickjacking protection:** The `/oauth/authorize` consent route (including locale-prefixed paths) always sends `X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors 'none'`, even when `ENABLE_FEATURE_SECURITY_HEADERS=false`.
