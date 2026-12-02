# Data Providers

Ghostfolio queries providers listed in the `DATA_SOURCES` JSON array. By default:

```bash
DATA_SOURCES='["COINGECKO","MANUAL","YAHOO"]'
```

## Supported Providers

| DataSource Enum           | Coverage                                                                                                    | Auth / API Key                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `YAHOO`                   | Global equities, ETFs, FX rates, indices ([Yahoo Finance](https://finance.yahoo.com))                       | None                                                                            |
| `COINGECKO`               | Cryptocurrencies ([CoinGecko](https://www.coingecko.com))                                                   | Optional `API_KEY_COINGECKO_DEMO` or `API_KEY_COINGECKO_PRO`                    |
| `MANUAL`                  | Custom/unlisted assets with manually entered or scraped prices                                              | None                                                                            |
| `GHOSTFOLIO`              | Hosted Ghostfolio Data Provider (max 20 symbols/request; auto-enabled when API key is set)                  | `API_KEY_GHOSTFOLIO` (runtime [Admin Property](/self-hosting/admin-properties)) |
| `ALPHA_VANTAGE`           | Symbol search & daily USD cryptocurrency historical data ([Alpha Vantage](https://www.alphavantage.co))     | `API_KEY_ALPHA_VANTAGE`                                                         |
| `EOD_HISTORICAL_DATA`     | Global market data ([EODHD](https://eodhd.com))                                                             | `API_KEY_EOD_HISTORICAL_DATA`                                                   |
| `FINANCIAL_MODELING_PREP` | Equities & profiles ([Financial Modeling Prep](https://site.financialmodelingprep.com/))                    | `API_KEY_FINANCIAL_MODELING_PREP`                                               |
| `GOOGLE_SHEETS`           | Custom price feeds from [Google Sheets](https://workspace.google.com/products/sheets/)                      | `GOOGLE_SHEETS_ACCOUNT`, `GOOGLE_SHEETS_ID`, `GOOGLE_SHEETS_PRIVATE_KEY`        |
| `RAPID_API`               | Fear & Greed Index for Stocks (`DATA_SOURCE_FEAR_AND_GREED_INDEX_STOCKS`, [RapidAPI](https://rapidapi.com)) | `API_KEY_RAPID_API`                                                             |

::: info Premium Provider Gating
`EOD_HISTORICAL_DATA` and `GHOSTFOLIO` are marked as premium providers. On standard self-hosted instances (`ENABLE_FEATURE_SUBSCRIPTION=false`), all configured providers are available to users; when `ENABLE_FEATURE_SUBSCRIPTION=true`, access is restricted to `Premium` accounts.
:::

### Google Sheets Spreadsheet Format

When using `GOOGLE_SHEETS`:

- Create an **`Overview`** tab with `symbol` and `marketPrice` columns for live quotes.
- Create one **per-symbol tab** (named after the symbol) with date in column `A` and close price in column `B` starting at row 2 for historical market data.

## Data Enhancers

Asset profiles can be enriched by three built-in data enhancers:

- **[OpenFIGI](https://www.openfigi.com):** Enriches `EQUITY` (`ETF`/`STOCK`) profiles with FIGI identifiers (`figi`, `figiComposite`, `figiShareClass`). `API_KEY_OPEN_FIGI` is optional (anonymous requests work with lower rate limits).
- **[Trackinsight](https://www.trackinsight.com):** Enriches `EQUITY` (`ETF`/`MUTUALFUND`) profiles with `cusip`, `isin`, `countries`, `sectors`, and top `holdings` (applied only when total holdings weight is ≥ `85%`).
- **Yahoo Finance:** Enriches `YAHOO` profiles (or any profile with an `isin`) with `countries`, `sectors`, and `url`.

Use a profile's `symbolMapping` field to override the symbol sent to a specific enhancer (for example, mapping a Yahoo ticker to its Trackinsight or OpenFIGI identifier).

## Manual Assets & Price Scraping

Custom assets using `DataSource.MANUAL` follow two symbol rules:

- **`GF_*` prefix:** Reserved for **Admin-created global** asset profiles (`userId: null`). Users and imports can reference an existing `GF_*` profile, but cannot create a new one with the `GF_` prefix.
- **UUID symbols:** New user-scoped `MANUAL` assets must use a valid UUID as their `symbol`.

### Automated Price Scraping

`MANUAL` asset profiles support an optional `scraperConfiguration` to fetch or populate quotes automatically:

- **`defaultMarketPrice`:** Optional fixed numeric price. When set, historical gathering fills every day in the requested range with `defaultMarketPrice` and **bypasses HTTP scraping**.
- **`url` & `headers`:** Target endpoint (`http://` or `https://`) and optional HTTP headers.
- **`selector`:** JSONPath expression when the response `content-type` is `application/json`, or a CSS selector (parsed with [Cheerio](https://cheerio.js.org/)) for HTML pages (selects the first matching element and parses the first line containing a digit).
- **`locale`:** Optional locale for number parsing (falls back to `<html lang="...">` on HTML pages).
- **`mode`:** `'instant'` scrapes on every uncached/live quote lookup; `'lazy'` (default) scrapes only during scheduled or uncached refreshes. Without `defaultMarketPrice`, historical scraping records a single price point for **yesterday UTC**.

## Market Data Lifecycle & Overrides

- **Close vs. Intraday & Carry-Forward:** Market data records store a `state` (`CLOSE` or `INTRADAY`) and an `isCarriedForward` flag. Weekends and market holidays carry forward the last known close price (`isCarriedForward: true`).
- **Gathering Frequency & Priority:** Profiles default to `DAILY` gathering (`HOURLY` enables intraday hourly updates). Recent 7-day gathering prioritizes currencies (`HIGH`) → subscribed-user symbols (`MEDIUM`) → remaining symbols (`LOW`), skipping symbols that already have non-carried-forward `CLOSE` data from yesterday or later.
- **Delisted Assets:** When a provider reports a symbol as delisted, Ghostfolio automatically sets `isActive: false` on the asset profile and discards the gathering job.
- **Admin Overrides:** Admin edits to `assetClass`, `assetSubClass`, `countries`, `holdings`, `name`, `sectors`, and `url` are stored as asset profile overrides and persist across automated provider refreshes.

## Provider Mapping & Custom Cryptocurrencies

Use `DATA_SOURCE_MAPPING` (e.g., `{"YAHOO": "GHOSTFOLIO"}`) and `CUSTOM_CRYPTOCURRENCIES` (`Record<string, string>`) in [Admin Properties](/self-hosting/admin-properties) to remap providers or register additional crypto tickers. Both properties are loaded once at module startup and **require an API restart** after changes.
