# Performance Calculations & Accounting

Ghostfolio’s portfolio engine computes total return across multi-currency accounts and follows specific accounting rules for fees, cash, excluded holdings, splits, and time zones.

## Calculation Methods

Users can choose between two implemented calculation methods in account settings (`PerformanceCalculationType`):

| Method                                       | Code   | How It Measures Return                                                                                                                                  |
| -------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Return on Average Investment** _(default)_ | `ROAI` | Total return relative to time-weighted average invested capital over the period (only `BUY`/`SELL` with positive prior value accumulate weighted days). |
| **Return on Investment**                     | `ROI`  | Total return divided by cumulative positive net investment changes (sells do not shrink the denominator, so realized gains retain their invested base). |

_(Note: `MWR` and `TWR` exist as enum placeholders in the codebase but are not yet implemented.)_

### Gross vs. Net Performance & Currency Effect

- **Gross performance:** `currentValue - totalInvestment + realizedGainsFromSells + dividends`
- **Net performance:** `grossPerformance - fees` (subtracts both per-order `fee` fields and standalone `FEE` activities)
- **Currency effect:** Both gross and net performance are computed both **currency-neutral** (valuing historical cash flows at the current exchange rate) and **with currency effect** (`*WithCurrencyEffect`, using historical exchange rates at each activity date).
- **Dividend yield:** Annualized `totalDividendInBaseCurrency / investedCapital` over `daysInMarket` (computed both currency-neutral and with currency effect).

## Asset Classification & Activity Types

### Asset Classes & Subclasses

- **`AssetClass` (6):** `ALTERNATIVE_INVESTMENT`, `COMMODITY`, `EQUITY`, `FIXED_INCOME`, `LIQUIDITY`, `REAL_ESTATE`
- **`AssetSubClass` (11):** `BOND`, `CASH`, `COLLECTIBLE`, `COMMODITY`, `CRYPTOCURRENCY`, `ETF`, `LOAN`, `MUTUALFUND`, `PRECIOUS_METAL`, `PRIVATE_EQUITY`, `STOCK`

### Activity Types

Ghostfolio separates **investment** activities from **non-investment** activities:

| Group          | Activity Types                 | Accounting Behavior                                                                                                                                                                                      |
| -------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Investment     | `BUY`, `SELL`, `DIVIDEND`      | Adjust holding quantity (`BUY`/`SELL`) and total return (`DIVIDEND`).                                                                                                                                    |
| Non-investment | `FEE`, `INTEREST`, `LIABILITY` | Do not affect holding quantity. `FEE` reduces net performance; `INTEREST` is tracked separately; `LIABILITY` is subtracted from Net Worth (`totalAssets + excludedAccountsAndActivities - liabilities`). |

## Accounting Rules

### Cash & Account Balances

- **Base-currency cash** is **excluded** from portfolio investment performance (no price appreciation or FX return), while still included in total cash, liquidity allocation, and Net Worth.
- **Foreign-currency cash** contributes currency performance as exchange rates move.
- **Point-in-time Account Balances (`AccountBalance`):** Dated cash balance snapshots per account (unique per account and date; future-dated balances are ignored) feed into total cash, liquidity allocation, Net Worth, and the historical portfolio chart.

### Excluded Accounts, Activities & System Tags

Exclusion and classification behaviors are driven by built-in **system tags** rather than separate boolean flags:

| System Tag                | UUID                                   | Effect                                                                                                                                                                                                            |
| ------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Exclude from Analysis** | `f2e868af-8333-459f-b161-cbc6544c24bd` | Applied to an account or individual activities. Omitted from performance calculations (`ROAI` / `ROI`) and holdings analysis, but still counted in Net Worth under `excludedAccountsAndActivities`.               |
| **Emergency Fund**        | `4452656d-9fa4-4bd0-ba38-70492e31d180` | Classifies accounts or activities as part of the emergency fund (combined with the user’s cash emergency-fund target). **FIRE Wealth** is calculated as `max(0, totalAssetsInBaseCurrency - totalEmergencyFund)`. |
| **Draft**                 | `0c077abd-eca2-4cbb-818c-6cefbf2d169a` | Excludes draft activities from portfolio calculations until finalized.                                                                                                                                            |
| **Demo**                  | `efa08cb3-9b9d-4974-ac68-db13a19c4874` | Marks sample/demo records.                                                                                                                                                                                        |

### Manual Asset Valuation & Holding Filters

- **Manual asset fallback:** If a `MANUAL` asset has no market data on the valuation end date, Ghostfolio falls back to the latest `BUY`/`SELL` activity’s `unitPrice`.
- **Holding status filter:** Portfolio holdings and performance can be filtered by `ACTIVE` (open positions) or `CLOSED` (fully exited positions).

### Same-Day Activity Ordering

Because intra-day timestamps are not tracked, if a holding’s quantity is non-negative at both the start and end of a day but processing that day’s activities in their stored order would temporarily dip the quantity below zero, Ghostfolio automatically processes `BUY` activities before `SELL` activities on that day.

### Stock Splits

Historical splits are stored as exact integer `numerator` / `denominator` ratios (e.g., `4:1` split or `1:10` reverse split). Ghostfolio adjusts activities strictly **before** the split date (`quantity * ratio`, `unitPrice / ratio`) without rewriting original activity records; market data is left untouched because providers already serve split-adjusted historical prices.

### Market Data Time Zones

Historical market data dates are normalized to **UTC** across the portfolio calculator and market-data endpoints to prevent off-by-one day shifts when the server or browser runs in time zones ahead of or behind UTC.
