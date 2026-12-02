# Ghostfolio AI (OpenRouter)

Ghostfolio’s AI features are powered by [OpenRouter](https://openrouter.ai) (`@openrouter/ai-sdk-provider` + [Vercel AI SDK](https://ai-sdk.dev)) and configured through runtime [Admin Properties](/self-hosting/admin-properties) rather than environment variables.

## Required Runtime Properties

Configure these keys in the `Property` table (via Admin Control or database):

| Property Key                  | Purpose                                                                     |
| ----------------------------- | --------------------------------------------------------------------------- |
| `API_KEY_OPENROUTER`          | OpenRouter API key (enables AI features)                                    |
| `OPENROUTER_MODEL`            | Default model ID used as fallback across AI endpoints                       |
| `OPENROUTER_MODEL_AGENT`      | Optional model override for agentic activity extraction / symbol resolution |
| `OPENROUTER_MODEL_VISION`     | Optional vision-capable model override for PDF / JPEG / PNG extraction      |
| `OPENROUTER_MODEL_WEB_FETCH`  | Optional model override for OpenRouter web-fetch routing                    |
| `OPENROUTER_ENGINE_WEB_FETCH` | Optional engine override for web-fetch requests                             |

Admins can verify OpenRouter connectivity via `GET /api/v1/health/ai` (30-second timeout).

## Extracting Activities from Files

`POST /api/v1/ai/activities` parses unstructured broker statements or screenshots and returns candidate activities **without saving them** (the client lets the user review and submit selected items to `POST /api/v1/import`). Standard Ghostfolio JSON exports and structured CSVs (such as IBKR Flex exports) are still parsed locally in the browser without AI or the 25-row limit.

::: info Permission Gating
`POST /api/v1/ai/activities` requires the `enableGhostfolioAi` permission. Currently, `enableGhostfolioAi` is only granted when `ENABLE_FEATURE_SUBSCRIPTION=true`, the user has a `Premium` subscription, and `isExperimentalFeatures` is enabled in user settings (standard self-hosted instances with `ENABLE_FEATURE_SUBSCRIPTION=false` do not receive this permission). `GET /api/v1/ai/prompt/:mode` and `WEB_FETCH_ROUTES` work independently.
:::

### Constraints & Behavior

- **Accepted formats:** UTF-8 `CSV`, `JPEG`, `PDF`, and `PNG` (validated by content/media type).
- **File size limit:** **10 MB** (`AI_ACTIVITIES_FILE_MAXIMUM_SIZE`).
- **CSV row cap:** **25 data rows** per upload (`AI_MAX_ACTIVITIES`).
- **Timeout & cancellation:** Requests time out after **2 minutes** (`AI_ACTIVITIES_TIMEOUT`) and abort model calls immediately if the client disconnects.
- **Rate limit:** **25 requests per week per user** (`THROTTLE_AI_ACTIVITIES_LIMIT` / `THROTTLE_AI_ACTIVITIES_TTL`), tracked by `user.id` rather than IP address.

## Portfolio Prompt Generation

`GET /api/v1/ai/prompt/:mode` generates structured portfolio prompts localized to the user’s language and base currency, supporting standard portfolio filters (`accounts`, `assetClasses`, `dataSource`, `symbol`, `tags`).

## Fetch Routing (`WEB_FETCH_ROUTES` & `PROXY_ROUTES`)

Outbound HTTP requests can be routed selectively through either:

- **`PROXY_ROUTES`**: HTTP proxy routing rules for blocked or geo-restricted data provider endpoints.
- **`WEB_FETCH_ROUTES`**: JSON array of route rules that delegate matching URLs to OpenRouter’s web-fetch tool (uses `OPENROUTER_MODEL_WEB_FETCH` / `OPENROUTER_ENGINE_WEB_FETCH`, falling back to `OPENROUTER_MODEL`).
