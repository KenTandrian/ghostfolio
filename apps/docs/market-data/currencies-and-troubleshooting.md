# Currencies & Troubleshooting

Self-hosted instances are responsible for gathering and maintaining historical exchange rates for currencies used in activities and accounts.

## How Exchange Rates Work

- Ghostfolio tracks FX pairs against `USD` (e.g., `USDEUR`, `USDIDR`, `USDGBP`) using the provider set in `DATA_SOURCE_EXCHANGE_RATES` (default: `YAHOO`).
- Active currencies are automatically discovered from `USD`, all account currencies, all asset profile currencies, and the `CURRENCIES` [Admin Property](/self-hosting/admin-properties).
- Non-USD cross-rates (e.g., `EUR → IDR`) are derived automatically via `USD` (`(1 / USDEUR) * USDIDR`) when no direct pair exists.
- When `ENABLE_FEATURE_GATHER_NEW_EXCHANGE_RATES=true` (the default), adding an asset in a new currency automatically re-initializes exchange rate loading (after a 5-second debounce) and enqueues historical gathering back to the first activity date.
- Missing historical FX dates are backfilled backwards from the most recent available rate (defaulting to `1` if no rates exist at all).

## Resolving `No exchange rate has been found`

If portfolio calculations log an error such as:

```text
No exchange rate has been found for EURUSD at 2024-01-01. Please complement market data for USDEUR.
```

Trigger a one-time historical backfill:

1. Open **Admin Control → Market Data**.
2. Select **Filter by Currencies**.
3. Locate the relevant `USD<CCY>` pair (e.g., `USDEUR` or `USDIDR`).
4. Open its menu and run **Gather Historical Market Data**.

### Derived Subunit Currencies

Ghostfolio supports **four** derived subunit currencies (all scaled by a factor of `100`):

| Subunit | Parent Currency | FX Handling                                                        |
| ------- | --------------- | ------------------------------------------------------------------ |
| `GBp`   | `GBP`           | Derived from `USDGBP` (gather historical data for `USDGBP`)        |
| `ILA`   | `ILS`           | Derived from `USDILS` (gather historical data for `USDILS`)        |
| `ZAc`   | `ZAR`           | Derived from `USDZAR` (gather historical data for `USDZAR`)        |
| `USX`   | `USD`           | Hardcoded to `USDUSX = 100` (no external provider lookup required) |

Derived subunits do not have their own external FX pairs—always gather historical market data for the **parent currency**.

## Adding a Currency Manually

If you need a currency before recording an activity in it:

1. Open **Admin Control → Market Data**.
2. Click **+** → **Add Currency** and enter the ISO code (e.g., `IDR` or `EUR`). Updating `CURRENCIES` via the Admin API immediately reloads active currencies without restarting.
3. Filter by Currencies, find `USD<CCY>`, and run **Gather Historical Market Data**.

## Platforms vs. Accounts

- **Accounts** represent individual brokerage, savings, or wallet accounts (each with its own currency and cash balances).
- **Platforms** group multiple accounts under the same institution (e.g., a trading account and a cash account at the same bank) so Ghostfolio can surface platform concentration risk. Configure platforms in **Admin Control → Settings**.
