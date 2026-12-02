# Benchmarks & Portfolio X-Ray

Ghostfolio includes configurable market benchmarks for trend comparison and an automated **Portfolio X-Ray** rules engine that checks diversification, liquidity, emergency fund coverage, and fees.

## Benchmarks

Benchmarks are configured via the `BENCHMARKS` [Admin Property](/self-hosting/admin-properties) as an array of `{ symbolProfileId, enableSharing? }` objects (managed in **Admin Control → Market Data** or via `/api/v1/benchmarks`).

### Trend & Market Condition Metrics

For each configured benchmark, Ghostfolio computes:

- **Moving-average trends:** 50-day (`trend50d`) and 200-day (`trend200d`) trends relative to current price.
- **All-time high drawdown & `marketCondition`:**
  - `ALL_TIME_HIGH` — at or above all-time high (`>= 0%` drawdown)
  - `BEAR_MARKET` — down `20%` or more from all-time high (`<= -20%`)
  - `NEUTRAL_MARKET` — otherwise

### Caching & Historical Depth

- Benchmark responses are cached in Redis with soft-expiration background refresh.
- During full historical gathering, benchmark and watchlist symbols are fetched back to `min(earliestOrderDate, 10 years ago)` (matching FX pairs).

## Portfolio X-Ray Rules

`GET /api/v1/portfolio/report` evaluates **17 built-in rules across 8 categories** to highlight portfolio risks and imbalances:

| Category                         | Rules                                                                                                                                                                                            | Default Thresholds                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| **Liquidity**                    | `BuyingPower`                                                                                                                                                                                    | `thresholdMin: 0`                                                                                                |
| **Emergency Fund**               | `EmergencyFundSetup`, `EmergencyFundCoverage` _(evaluated when total emergency fund > 0)_                                                                                                        | —                                                                                                                |
| **Currency Cluster Risk**        | `CurrencyClusterRiskBaseCurrencyCurrentInvestment`, `CurrencyClusterRiskCurrentInvestment`                                                                                                       | `CurrencyClusterRiskCurrentInvestment`: `thresholdMax: 0.5` (50%)                                                |
| **Asset Class Cluster Risk**     | `AssetClassClusterRiskEquity`, `AssetClassClusterRiskFixedIncome`                                                                                                                                | Equity `0.78–0.82`, Fixed Income `0.18–0.22`                                                                     |
| **Account Cluster Risk**         | `AccountClusterRiskCurrentInvestment`, `AccountClusterRiskSingleAccount`                                                                                                                         | `AccountClusterRiskCurrentInvestment`: `thresholdMax: 0.5` (50%)                                                 |
| **Economic Market Cluster Risk** | `EconomicMarketClusterRiskDevelopedMarkets`, `EconomicMarketClusterRiskEmergingMarkets`                                                                                                          | Developed `0.68–0.72`, Emerging `0.28–0.32`                                                                      |
| **Regional Market Cluster Risk** | `RegionalMarketClusterRiskAsiaPacific`, `RegionalMarketClusterRiskEmergingMarkets`, `RegionalMarketClusterRiskEurope`, `RegionalMarketClusterRiskJapan`, `RegionalMarketClusterRiskNorthAmerica` | Asia-Pacific `0.02–0.03`, Emerging `0.08–0.12`, Europe `0.11–0.15`, Japan `0.04–0.06`, North America `0.65–0.69` |
| **Fees**                         | `FeeRatioTotalInvestmentVolume`                                                                                                                                                                  | `thresholdMax: 0.01` (1%)                                                                                        |

### Customizing Rules

Each rule can be individually enabled or disabled (`isActive`, default `true`) and its `thresholdMin` / `thresholdMax` overridden per user via `userSettings.xRayRules[ruleKey]` (`PUT /api/v1/user/setting`).

::: info Visibility & Redaction
`GET /api/v1/portfolio/report` redacts rule details (`rules: null`) and zeroes summary statistics when the caller lacks the `portfolio:read:values` scope, has Restricted View enabled, or is on a `Basic` subscription (`ENABLE_FEATURE_SUBSCRIPTION=true`).
:::
