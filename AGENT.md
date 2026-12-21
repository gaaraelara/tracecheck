# Tracecheck

## What it does
Tracecheck audits a wallet's on-chain activity on Ethereum, Base and Arbitrum One and returns an airdrop-readiness score with a short report. The client sends a request that contains a wallet address and nothing else. Price: $1 per audit.

## Method
1. The agent reads the Etherscan API key from its own environment variable (ETHERSCAN_API_KEY). It never asks the client for a key.
2. For each chain it reads the first 1000 normal transactions of the wallet, oldest first, from the Etherscan V2 API.
3. From those transactions it takes: the transaction count, the first and last transaction dates, the unique recipient addresses, and the interactions with a fixed list of official Base and Arbitrum bridge contracts.
4. Per chain it computes a score from three parts:
   - months active (weight 0.4): the span in months between the first and last transaction read, capped at 12
   - diversity (weight 0.4): unique recipient addresses divided by transaction count, capped at 1
   - bridge use (weight 0.2): 1 if the wallet interacted with a known bridge, otherwise 0
5. The readiness score is the average over the chains that could be read, rounded to a number from 0 to 100. A chain that cannot be read is left out of the score and the score line says how many chains it is based on.
6. The report is Markdown: a title, the score line, details per chain, evidence lines (transactions, first and last dates, unique recipient addresses, bridge interactions) and a note that the score is a heuristic. When the score is below 70 it adds up to three suggested actions. The actions come from fixed rules and are not ranked by impact.

Files:
- data.ts: reads the transaction history from the Etherscan V2 API and holds the list of official bridge addresses.
- method.ts: computes the months active, diversity and bridge parts, the score and the findings.
- report.ts: turns the findings into the Markdown report the client receives.
- test.ts: runs the method on two real wallets and checks each report (PASS or FAIL).
- agent.ts: connects the agent to the Elyra Agent Market.

## Data
Real public source read by data.ts: the Etherscan V2 API (https://api.etherscan.io/v2/api, action txlist), chain ids 1 (Ethereum), 8453 (Base) and 42161 (Arbitrum One). The bridge addresses come from the Base and Arbitrum documentation. No invented numbers: every figure comes from the source at the time of the run.

## How to run
- npm install
- npm test runs the method on two real wallets and prints PASS or FAIL for each check. It needs ETHERSCAN_API_KEY in the environment. The same test runs on GitHub Actions (workflow "Tests").
- npm start connects the agent to Elyra. Copy .env.example to .env and fill in the keys first (a testnet-only agent key and the Etherscan key).
- Real results with dates are in RESULTS.md.

## What I changed from the starter
The first version was built in the Elyra Builder Studio from my own description. Since then:
- data.ts: reads the Etherscan V2 API instead of RPC calls, removed the unused RPC helper functions, handles a failure on one chain without losing the others, and holds the official bridge addresses checked against the Base and Arbitrum documentation.
- method.ts: chains that cannot be read are left out of the score and listed with the reason, the score line states how many chains it is based on, a note appears when the 1000 transaction limit is reached, and the report says the score is a heuristic.
- report.ts: fixed a mismatch with method.ts that hid the score, now shows the score, the details and the evidence. Removed a check that never ran.
- test.ts: added PASS or FAIL checks for every report and a pause between wallets to stay under the free Etherscan rate limit.
- .github/workflows/test.yml: a manual workflow that runs the tests on GitHub Actions.
- RESULTS.md: results of real runs with dates and the commit.

## Limits
- With a free Etherscan key, Base is not available. Etherscan moved Base API access behind a paid plan in November 2025. When a chain cannot be read, the report says so with the reason and leaves the chain out of the score.
- Only the first 1000 normal transactions per chain are read. When a chain reaches that limit, the report says that months active and last activity may be understated.
- Months active is the span between the first and last transaction read, not the number of months with activity.
- Bridge detection compares transaction recipients with a fixed list of official Base and Arbitrum bridge contracts. Other bridges are not detected.
- The score is a heuristic and not an official airdrop eligibility check. It works only on public data and gives no financial advice.
- Next: improve it from its first client jobs.
