# Results

Tracecheck 0.1.0. Every number below comes from a real run of `npm test` on GitHub Actions (workflow "Tests"). The runs are read-only and use public wallet addresses.

## Latest run

Date: 2026-12-21, 19:56 UTC (2026-12-22, 02:56 WIB)
Version: commit f9ab0f2 on main
Data source: Etherscan V2 API, free plan, chains Ethereum, Base and Arbitrum
Checks: 10 passed, 0 failed

### Wallet 1: 0x4fdaDE509673273D96e2E17b2a6B0B592258EBf2

Score: 56/100 (based on 2 of 3 chains)

| Chain | Status | Months active | Diversity | Txs read | Unique addresses | Bridge interactions |
|---|---|---|---|---|---|---|
| Ethereum | ok | 19 | 47% | 72 | 34 | 0 |
| Arbitrum | ok | 22 | 34% | 65 | 22 | 0 |
| Base | unavailable (Etherscan unavailable for chain base: NOTOK) | - | - | - | - | - |

Suggested action: interact with a known bridge on each chain.

### Wallet 2: 0x742d35Cc6634C0532925a3b844Bc454e4438f44e

Score: 31/100 (based on 2 of 3 chains)

| Chain | Status | Months active | Diversity | Txs read | Unique addresses | Bridge interactions |
|---|---|---|---|---|---|---|
| Ethereum | ok, 1000 transaction limit reached | 5 | 3% | 1000 | 31 | 0 |
| Arbitrum | ok | 45 | 13% | 48 | 6 | 0 |
| Base | unavailable (Etherscan unavailable for chain base: NOTOK) | - | - | - | - | - |

Suggested actions: interact with a known bridge on each chain, interact with a broader set of contracts.

### Checks run on every report

1. The report has the main header.
2. The report has a score line for the requested wallet, or says the score could not be computed.
3. The report contains no undefined, NaN or [object.
4. The report says the score is a heuristic.
5. The report does not contain the Etherscan API key.

## First run

Date: 2026-12-20, 15:48 UTC (22:48 WIB)
Version: commit fd47545 on main (the test only printed the reports, it had no checks yet)

| Wallet | Score | Chains read |
|---|---|---|
| 0x4fdaDE509673273D96e2E17b2a6B0B592258EBf2 | 56/100 | Ethereum, Arbitrum |
| 0x742d35Cc6634C0532925a3b844Bc454e4438f44e | 18/100 | Ethereum only |

In this run Arbitrum was unavailable for wallet 2, and the two requests were sent about one second apart.

## What these runs show

- The report renders a score, details per chain, suggested actions and evidence.
- A chain that cannot be read is listed as unavailable and left out of the score instead of counting as zero. The score line says how many chains it is based on.
- When a wallet reaches the 1000 transaction limit, the report says so.
- The scores of wallet 1 were identical in both runs.
- Each run took about 2 seconds.

## Known limits

- Base was unavailable with the free Etherscan key in every run. Etherscan moved Base behind a paid plan in November 2025.
- Arbitrum was unavailable once (first run, wallet 2, requests sent back to back) and readable in the latest run after a 1.5 second pause between wallets was added. The reason for the first failure was not captured, so the cause is not confirmed.
- Months active is the span between the first and last transaction read, not the number of months with activity.
- Only the first 1000 normal transactions per chain are read, so dates for very active wallets are understated. Wallet 2 on Ethereum shows activity only from 2018-04-28 to 2018-08-12 for this reason.
- The score is a heuristic and not an official airdrop eligibility check.
- The Elyra builder dashboard test job has not been run yet.
