# Auth, OIDC & Security

## Credential & Auth Model

Ghostfolio separates interactive user sessions from programmatic and delegated access:

| Mechanism                   | How It Authenticates                                                                                                                    | Typical Use                                                     |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **Security Token → JWT**    | Exchange security token at `POST /api/v1/auth/anonymous` for a Bearer JWT (`180`-day expiry; signup JWTs expire in `30` days)           | Interactive login & Public REST API scripts                     |
| **WebAuthn / Passkeys**     | Platform authenticator / biometric login (`/api/v1/auth/webauthn/*`)                                                                    | Passwordless browser/device login                               |
| **OIDC / Google OAuth 2.0** | External [OIDC](https://openid.net/developers/how-connect-works/) (`ENABLE_FEATURE_AUTH_OIDC`) or Google (`ENABLE_FEATURE_AUTH_GOOGLE`) | SSO / identity-provider login                                   |
| **API Keys**                | `Authorization: Api-Key <KEY>` header (created via `POST /api/v1/api-keys`)                                                             | Service-to-service access to Ghostfolio Data Provider endpoints |
| **Access Grants**           | Scoped grants created in **My Ghostfolio → Access** (`PRIVATE`, `PUBLIC`, `MCP`)                                                        | Shared portfolios, delegated writes, & MCP AI clients           |

See [Access, Sharing & View Modes](/auth/access-and-sharing) for how `PRIVATE`, `PUBLIC`, and `MCP` grants, fine-grained scopes, and impersonation guards work.

## WebAuthn / Passkeys

Ghostfolio supports passwordless login using platform authenticators (such as Touch ID, Face ID, or Windows Hello) with discoverable credentials and a 60-second challenge timeout.

- **`ROOT_URL` Requirement:** The server derives the expected origin and relying-party ID (`rpID`) directly from `ROOT_URL`. If `ROOT_URL` does not match the hostname/origin users visit in their browser, WebAuthn registration and authentication will fail.
- **Device Management:** Registered devices are tracked per user and can be deregistered via `DELETE /api/v1/auth-devices/:id`.

## OpenID Connect (OIDC)

Ghostfolio supports OIDC authentication alongside or instead of security-token login.

### Required Variables

When `ENABLE_FEATURE_AUTH_OIDC=true`, these variables are enforced at startup:

```bash
ENABLE_FEATURE_AUTH_OIDC=true
OIDC_ISSUER=https://auth.example.com/application/o/ghostfolio/
OIDC_CLIENT_ID=your-client-id
OIDC_CLIENT_SECRET=your-client-secret
```

### Discovery vs. Manual Overrides

By default, Ghostfolio discovers endpoints via `${OIDC_ISSUER}/.well-known/openid-configuration`. Only set overrides if your provider exposes non-standard endpoints:

| Variable                 | Default                                                          |
| ------------------------ | ---------------------------------------------------------------- |
| `OIDC_CALLBACK_URL`      | `${ROOT_URL}/api/auth/oidc/callback`                             |
| `OIDC_SCOPE`             | `["openid"]` _(JSON array, e.g. `["email","openid","profile"]`)_ |
| `OIDC_AUTHORIZATION_URL` | _(from discovery)_                                               |
| `OIDC_TOKEN_URL`         | _(from discovery)_                                               |
| `OIDC_USER_INFO_URL`     | _(from discovery)_                                               |

When `ENABLE_FEATURE_AUTH_OIDC=false`, `/api/auth/oidc` and `/api/auth/oidc/callback` return `403 Forbidden`.

::: warning Security Token UI vs. API Behavior
Setting `ENABLE_FEATURE_AUTH_TOKEN=false` hides the security-token login form in the client UI, but does **not** disable the `POST /api/v1/auth/anonymous` endpoint itself. Keep an admin account accessible via OIDC before hiding token login, and disable public registration via `IS_USER_SIGNUP_ENABLED=false` in [Admin Properties](/self-hosting/admin-properties).
:::

## Google OAuth 2.0

Enable Google sign-in with:

```bash
ENABLE_FEATURE_AUTH_GOOGLE=true
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_SECRET=your-google-client-secret
```

Configure `${ROOT_URL}/api/auth/google/callback` as an authorized redirect URI in your Google Cloud OAuth client. Login initiates at `GET /api/v1/auth/google`.

### OAuth State Cookie & Login Code Exchange

Both OIDC and Google OAuth flows bind each login attempt to a browser-side `oauth_state` cookie (`HttpOnly`, `SameSite=Lax`, `Path=/api`, `Secure` on HTTPS callbacks, 10-minute TTL):

- **Same-hostname requirement:** Sign-in must start on the **same hostname** as the configured callback URL (`OIDC_CALLBACK_URL` or `${ROOT_URL}/api/auth/google/callback`); otherwise the callback rejects the request with `403 Forbidden`.
- **Short-lived login code exchange:** Callbacks redirect to `/${lang}/auth#code=<loginCode>` rather than exposing the JWT in the URL. The client immediately exchanges the 5-minute code (together with the `oauth_state` cookie) via `POST /api/v1/auth/oauth/exchange-code` and clears the cookie.

## Roles & Permissions

Ghostfolio assigns one of four roles to every user:

| Role       | Purpose                                                                                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ADMIN`    | Full instance administration (settings, market data, users, Bull Board). Automatically granted to the first registered user.                                           |
| `USER`     | Standard portfolio owner. Anonymous users can rotate their own security token (`POST /api/v1/user/access-token`) and delete their own account (`DELETE /api/v1/user`). |
| `DEMO`     | Read-only demonstration account (referenced by `DEMO_USER_ID`).                                                                                                        |
| `INACTIVE` | Disabled account. When `ENABLE_FEATURE_SUBSCRIPTION=true`, inactive accounts receive `429 Too Many Requests` on JWT and API-Key auth.                                  |

When `ENABLE_FEATURE_SUBSCRIPTION=true` (Ghostfolio Cloud / SaaS mode), permissions are further split into `Basic` and `Premium` tiers (`Basic` restricts access grants, custom tags, watchlists, AI prompts, custom asset profile market data, and redacts chart/monetary details on `/portfolio/dividends`, `/portfolio/investments`, `/portfolio/performance`, and `/portfolio/report`; `Premium` enables API keys, Ghostfolio Data Provider, unlimited imports, and experimental AI features). On standard self-hosted instances (`ENABLE_FEATURE_SUBSCRIPTION=false`), all standard features are available to `USER` accounts.

## HTTP Security Headers

Setting `ENABLE_FEATURE_SECURITY_HEADERS=true` (or `ENABLE_FEATURE_SUBSCRIPTION=true`) enables [Helmet](https://helmetjs.github.io/) security headers, including `Content-Security-Policy` and `X-Frame-Options`.

- **Embedding:** Other origins cannot embed Ghostfolio pages via `iframe` when enabled. The MCP OAuth consent route (`/oauth/authorize`, including locale-prefixed paths) always enforces `X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors 'none'` regardless of `ENABLE_FEATURE_SECURITY_HEADERS`.
- **Self-Hosted HTTP Compatibility:** When `ENABLE_FEATURE_SUBSCRIPTION=false`, Ghostfolio disables `Cross-Origin-Opener-Policy`, `Strict-Transport-Security` (HSTS), and CSP `upgrade-insecure-requests` so plain HTTP LAN deployments continue to work. Configure HSTS at your reverse proxy or Ingress instead.

## Read-Only Mode

Read-only mode requires **both** a startup flag and a runtime property:

1. Set `ENABLE_FEATURE_READ_ONLY_MODE=true` in your [Environment Variables](/self-hosting/configuration) to enable the read-only capability and admin toggle.
2. Set `IS_READ_ONLY_MODE=true` in [Admin Properties](/self-hosting/admin-properties) (or toggle it in Admin Control) to activate read-only mode.

When active, all mutating permissions (`create*`, `update*`, `delete*`, `enableGhostfolioAi`) are stripped across the API and `IS_USER_SIGNUP_ENABLED` is automatically set to `false`.
