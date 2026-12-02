# Public REST API

All authenticated endpoints use a **Bearer JWT** obtained by exchanging your account’s security token (or via OIDC/Google/WebAuthn login). See [Auth, OIDC & Security](/auth/oidc-and-security) for token lifetimes and API Key authentication.

## 1. Obtain a Bearer Token

```bash
curl -X POST http://localhost:3333/api/v1/auth/anonymous \
  -H "Content-Type: application/json" \
  -d '{ "accessToken": "<SECURITY_TOKEN>" }'
```

Pass the returned JWT on subsequent requests:

```http
Authorization: Bearer <JWT>
```

## 2. Import Activities & Portfolio Data

`POST /api/v1/import` _(requires Bearer token; supports `?dryRun=true` for validation & preview without saving)_

```json
{
  "activities": [
    {
      "accountId": "optional-account-id",
      "comment": "optional note",
      "currency": "USD",
      "dataSource": "YAHOO",
      "date": "2025-01-15T00:00:00.000Z",
      "fee": 1.5,
      "quantity": 5,
      "symbol": "MSFT",
      "type": "BUY",
      "unitPrice": 420.0
    }
  ]
}
```

- **Full payload support:** In addition to `activities`, the import body also accepts `accounts` (with `balances`), `assetProfiles` (with `marketData`), `platforms`, and `tags`. Existing accounts are reused automatically when `(name, currency)` is unambiguous.
- **`type`:** `BUY` | `DIVIDEND` | `FEE` | `INTEREST` | `LIABILITY` | `SELL`
- **`dataSource`:** Any enabled source in `DATA_SOURCES` (e.g., `YAHOO`, `COINGECKO`, `MANUAL`). `MANUAL` symbols must be a valid UUID or reference an existing Admin `GF_*` profile; ISINs in `symbol` are auto-resolved via the data provider before deduplication.
- **Duplicate detection:** Duplicate activities are tagged with `error: { code: "IS_DUPLICATE" }`. On a real import (`dryRun=false`), duplicates are **silently skipped**; with `?dryRun=true`, they are returned in the preview response with that error marker.
- **Batch limit:** Controlled by `MAX_ACTIVITIES_TO_IMPORT` (JSON body parser limit is `10 MB`).

### Automatic Dividend Gathering

`GET /api/v1/import/dividends/:dataSource/:symbol` fetches historical dividends since the symbol’s first recorded activity date and returns candidate `DIVIDEND` activities (annotating any already-recorded dividends with `IS_DUPLICATE`).

## 3. Export Portfolio Data

`GET /api/v1/export` _(requires Bearer token)_

Returns a JSON export (`200 OK`) containing `meta`, `accounts` (with balances and tags), `activities`, custom `assetProfiles` (with `marketData`), `platforms`, `tags`, and `user.settings`.

Supports optional query filters: `accounts`, `activityIds` (comma-separated UUIDs), `activityTypes`, `assetClasses`, `dataSource`, `range`, `symbol`, and `tags`.

## 4. Public Portfolio Snapshot (Experimental)

`GET /api/v1/public/<ACCESS_ID>/portfolio` _(no Bearer token required)_

Requires a **`PUBLIC`** access grant created under **My Ghostfolio → Access** (see [Access, Sharing & View Modes](/auth/access-and-sharing)). Returns relative performance ratios (e.g., `0.15` for `+15%`) for `1d`, `ytd`, and `max` with monetary values redacted.

## 5. Patch Asset Profile Metadata

`PATCH /api/v1/asset-profiles/<DATA_SOURCE>/<SYMBOL>` _(requires Admin Bearer token)_

Updates or overrides metadata for an existing asset profile, including `assetClass`, `assetSubClass`, `comment`, `countries` (`ISO 3166-1 alpha-2`), `currency`, `dataGatheringFrequency` (`DAILY` | `HOURLY`), `holdings`, `isActive`, `name`, `scraperConfiguration`, `sectors`, `symbolMapping`, and `url`. Each `holdings` entry requires `name` plus `weight` or `allocationInPercentage` (`0` to `1`; `weight` takes precedence if both are provided):

```json
{
  "countries": [{ "code": "US", "weight": 1 }],
  "sectors": [{ "name": "Technology", "weight": 1 }]
}
```

- **Changing an identifier:** Send `dataSource` and `symbol` together with no other fields (returns `409 Conflict` if the target already exists).
- **Converting to `MANUAL`:** Send only `{ "dataSource": "MANUAL" }`; Ghostfolio generates a new UUID symbol if the profile previously used a different provider.

## 6. Core Endpoint Groups

| Domain                      | Endpoints                                                                                                                                                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Activities**              | `GET/POST/DELETE /api/v1/activities`, `GET/PUT/DELETE /api/v1/activities/:id`                                                                                                                                                                                                       |
| **Accounts**                | `GET/POST /api/v1/accounts`, `GET/PUT/DELETE /api/v1/accounts/:id`, `GET/POST /api/v1/accounts/:id/balances`, `DELETE /api/v1/accounts/:id/balances/:balanceId`, `POST /api/v1/accounts/transfer-balance`                                                                           |
| **Portfolio**               | `GET /api/v1/portfolio/{details,dividends,holdings,investments,report}`, `GET /api/v1/portfolio/holding/:dataSource/:symbol`, `PUT /api/v1/portfolio/holding/:dataSource/:symbol/tags`, `GET /api/v2/portfolio/performance`                                                         |
| **Asset Profiles & Splits** | `GET /api/v1/asset-profiles`, `GET/POST/PATCH/DELETE /api/v1/asset-profiles/:dataSource/:symbol`, `POST /api/v1/asset-profiles/:dataSource/:symbol/merge`, `POST /api/v1/asset-profiles/:dataSource/:symbol/splits`, `DELETE /api/v1/asset-profiles/:dataSource/:symbol/splits/:id` |
| **Symbols & Benchmarks**    | `GET /api/v1/symbols/lookup`, `GET /api/v1/symbols/:dataSource/:symbol`, `GET /api/v1/symbols/:dataSource/:symbol/:dateString`, `/api/v1/benchmarks`                                                                                                                                |
| **Organization**            | `/api/v1/watchlist`, `/api/v1/tags`, `/api/v1/platforms`, `/api/v1/accesses`, `GET/PUT /api/v1/scratchpad` _(experimental)_                                                                                                                                                         |
| **Users & Admin**           | `GET/POST/DELETE /api/v1/user`, `PUT /api/v1/user/setting`, `POST /api/v1/user/access-token`, `/api/v1/users`, `/api/v1/admin/*` (`PUT /api/v1/admin/settings/:key`, `POST /api/v1/admin/market-data/:dataSource/:symbol/test`)                                                     |
