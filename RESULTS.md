# Results

Test run: 2026-12-20, 15:48 UTC (22:48 WIB), GitHub Actions workflow "Tests", command `npm test`
Version: Tracecheck 0.1.0, commit fd47545 on main
Data source: Etherscan V2 API, free plan, chains Ethereum, Base and Arbitrum
Wallets: two public addresses, read-only. The test did not send any transaction.

## Run 1: 0x4fdaDE509673273D96e2E17b2a6B0B592258EBf2

Score: 56/100 (based on 2 of 3 chains)

| Chain | Status | Months active | Diversity | Txs read | Unique addresses | Bridge interactions |
|---|---|---|---|---|---|---|
| Ethereum | ok | 19 | 47% | 72 | 34 | 0 |
| Arbitrum | ok | 22 | 34% | 65 | 22 | 0 |
| Base | unavailable (Etherscan unavailable for chain base: NOTOK) | - | - | - | - | - |

First and last transaction: Ethereum 2025-02-05 to 2026-08-03, Arbitrum 2025-01-28 to 2026-10-31.
Suggested action: interact with a known bridge on each chain.

## Run 2: 0x742d35Cc6634C0532925a3b844Bc454e4438f44e

Score: 18/100 (based on 1 of 3 chains)

| Chain | Status | Months active | Diversity | Txs read | Unique addresses | Bridge interactions |
|---|---|---|---|---|---|---|
| Ethereum | ok, 1000 transaction limit reached | 5 | 3% | 1000 | 31 | 0 |
| Base | unavailable (NOTOK) | - | - | - | - | - |
| Arbitrum | unavailable (NOTOK) | - | - | - | - | - |

First and last transaction read on Ethereum: 2018-04-28 to 2018-08-12.
Suggested actions: interact with a known bridge on each chain, interact with a broader set of contracts.

## What this run shows

- The report renders a score, per-chain details and evidence for each request.
- A chain that cannot be read is listed as unavailable and left out of the score, instead of counting as zero. The score line says how many chains it is based on.
- When a wallet reaches the 1000 transaction limit, the report says so.
- Both requests finished in about 2 seconds.

## Known limits seen in this run

- Base was unavailable in both runs with the free Etherscan key.
- Arbitrum was readable in run 1 and unavailable in run 2. The error text did not include the reason, so the cause is not confirmed.
- Months active is the span between the first and last transaction read, not the number of months with activity.
- Only the first 1000 normal transactions per chain are read, so dates for very active wallets are understated.
- The score is a heuristic and not an official airdrop eligibility check.
- The Elyra builder dashboard test job has not been run yet.
