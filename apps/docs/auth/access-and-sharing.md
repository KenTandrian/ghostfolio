# Access, Sharing & View Modes

Ghostfolio lets portfolio owners share read-only snapshots, delegate scoped access to other users, connect AI assistants via [MCP](/integrations/mcp), and hide monetary figures during screen sharing.

## Access Grant Types

Grants are managed in **My Ghostfolio → Access** (`/api/v1/accesses`) and come in three `AccessType` variants:

| Type      | Audience / Auth                                                                       | Capabilities & Limits                                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC`  | Unauthenticated visitors via `/p/:id` (`GET /api/v1/public/:accessId/portfolio`)      | Maximum scopes: `activity:read`, `portfolio:read`. Monetary values are always redacted. **Only `PUBLIC` grants support portfolio `filters`.**                         |
| `PRIVATE` | Another Ghostfolio user via `granteeUserId` and the `Impersonation-Id` request header | Supports all read/write scopes except `scratchpad:read` (13 scopes), optional `alias`, `expiresAt`, and `lastUsedAt` tracking.                                        |
| `MCP`     | AI clients authenticating to `/mcp` with `Authorization: Bearer <token>`              | Supports all 6 read scopes (including `scratchpad:read`) plus `account:update` and `activity:create`. Only `MCP` can pair write scopes with redacted monetary values. |

## Fine-Grained Scopes & Access Levels

Access grants use 14 granular scopes grouped into 4 access levels:

- **Read scopes:** `account:read`, `activity:read`, `portfolio:read`, `portfolio:read:values`, `scratchpad:read` (`MCP`-only), `watchlist:read`
- **Write scopes:** `account:create`, `account:update`, `account:delete`, `activity:create`, `activity:update`, `activity:delete`, `watchlist:create`, `watchlist:delete`

| Access Level                           | Included Scopes                                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `READ_RESTRICTED`                      | Read scopes **without** `portfolio:read:values` or `scratchpad:read` (monetary values redacted) |
| `READ`                                 | All read scopes including `portfolio:read:values` (and `scratchpad:read` for `MCP` grants)      |
| `CREATE_READ_RESTRICTED_UPDATE_DELETE` | Scoped write access paired with redacted monetary values and no `scratchpad:read` (`MCP` only)  |
| `CREATE_READ_UPDATE_DELETE`            | Full scoped read + write access                                                                 |

### Two-Axis Authorization & Fail-Closed Impersonation

When a request includes an `Impersonation-Id` header or an `MCP` token:

1. **Narrowing Only:** Both the caller's role permissions and the grant's scopes are evaluated—an access grant can only narrow permissions, never widen them.
2. **Fail-Closed Validation:** If an `Impersonation-Id` refers to a revoked, expired, or unknown grant, the API returns `403 Forbidden` rather than falling back to the caller's own portfolio.
3. **Write Protection:** Mutating endpoints during impersonation are blocked by default unless the route explicitly opts in or declares a matching write scope, in which case scope enforcement verifies the grant includes that scope.
4. **Non-Production Admin Impersonation:** In non-production environments, admins can pass any user ID as `Impersonation-Id` for read-only inspection (monetary values redacted).

## View Modes & Privacy Controls

Users can toggle privacy-focused display modes in their settings (`PUT /api/v1/user/setting`):

- **Restricted View (`isRestrictedView: true`):** Redacts absolute monetary amounts across both UI components and API responses (percentages and relative allocations remain visible). Useful for screenshots, demos, or screen sharing.
- **Zen Mode (`viewMode: "ZEN"`):** Switches the client to a minimal `/zen` layout (Overview and Holdings only) and redacts monetary values on portfolio endpoints. Navigating between `/home` and `/zen` automatically follows the user's configured `viewMode`.
