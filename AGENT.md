# Tracecheck

## What it does
My agent audits a wallet's on‑chain activity and scores its airdrop readiness for Ethereum, Base, and Arbitrum only. The client provides only a wallet address.

## Method
The agent reads free block‑explorer API keys from its own environment variables (no hard‑coded keys, never asked from the client). It queries the public explorer APIs for each chain, gathering total transaction count, first and last transaction dates, unique contract addresses interacted with, and any interactions with a predefined list of known bridge contracts per chain (reporting that unknown bridges cannot be detected). It then calculates months active, diversity metrics, and bridge usage, maps each metric to a weight, and computes a readiness score from 0‑100. The output is a JSON report with the score, satisfied criteria, gaps, and three highest‑impact actions, plus a short plain‑text summary. Missing data are noted. Price: $1 per audit.

- data.ts: DATA · where your agent's information comes from.
- test.ts: TEST · runs your method on a real example, without Elyra.
- agent.ts: Tracecheck · an agent for the Elyra Agent Market.
- method.ts: METHOD · the heart of your agent: what it does with the data.
- report.ts: REPORT · what the client receives.

## Data
Real public sources read by data.ts: Etherscan. No invented numbers: every figure comes from the source at the time of the run.

## What I changed from the starter
The first version was built in the Elyra Builder Studio from my own description.
- report.ts: Add a consistency check to the report: flag the wallet as low consistency if it was active in fewer than 3 distinct months on any chain, and name those months in the summary.
- data.ts: The URL is wrong. Please call the Etherscan V2 endpoint exactly in this form: https://api.etherscan.io/v2/api?chainid=<chainId>&module=account&action=txlist&address=<address>&page=1&offset=1000&sort=a
- data.ts: In data.ts only: remove the unused RPC helper functions (getRpcUrl, rpcRequest, getLatestBlock, getBlockTimestamp) and the unused month variable, make a failure on one chain mark only that chain as un
- data.ts: In data.ts only: fill knownBridges with these official addresses, comparing in lowercase (call toLowerCase on each address when building the sets). For ethereum use 0x3154Cf16ccdb4C6d922629664174b904d
- data.ts: In data.ts only: fix the bridge address lists. Write each address exactly as below in checksum form and call toLowerCase() when building the sets, do not retype them in lowercase. Ethereum: 0x3154Cf16

## Limits
It works only on public data and gives no financial advice. Next: improve it from its first client jobs.
