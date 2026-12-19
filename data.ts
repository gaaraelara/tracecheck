/*
 * DATA · where your agent's information comes from.
 * This module fetches on‑chain activity for a wallet address on Ethereum, Base and Arbitrum.
 * It uses the Etherscan V2 API for transaction history. The API key is read from
 * the environment variable ETHERSCAN_API_KEY. If a required endpoint is missing, the
 * function throws a clear error so the caller knows which source is not configured.
 */

export type Chain = "ethereum" | "base" | "arbitrum";

export interface TxInfo {
  hash: string;
  blockNumber: number;
  timestamp: number; // unix seconds
  to: string | null;
  from: string;
  value: string; // wei as string
}

export interface ChainData {
  chain: Chain;
  totalTxCount: number;
  firstTxDate: string | null; // ISO date or null if no tx
  lastTxDate: string | null;
  uniqueContracts: Set<string>;
  bridgeInteractions: Set<string>;
  hasReachedLimit: boolean; // true if 1000 or more transactions were returned
  unavailable: boolean; // true if the chain could not be queried
  unavailableReason?: string; // reason why the chain was unavailable
}

export interface Data {
  address: string;
  fetchedAt: string;
  chains: Record<Chain, ChainData>;
}

/**
 * Extracts an Ethereum address from the free‑form request string.
 * Throws if no address is found.
 */
function extractAddress(request: string): string {
  const match = request.match(/0x[a-fA-F0-9]{40}/);
  if (!match) throw new Error("Could not find a wallet address in the request");
  return match[0];
}

/**
 * Validate that all bridge addresses are correctly formatted.
 * Throws at module load time if any address is malformed.
 */
const bridgeAddressList = [
  // Ethereum bridges (checksum case)
  "0x3154Cf16ccdb4C6d922629664174b904d80F2C35",
  "0x49048044D57e1C92A77f79988d21Fa8fAF74E97e",
  "0x4Dbd4fc535Ac27206064B68FfCf827b0A60BAB3f",
  "0x72Ce9c846789fdB6fC1f34aC4AD25Dd9ef7031ef",
  "0xa3A7B6F88361F48403514059F1F16C8E78d60EeC",
  "0xd92023E9d9911199a6711321D1277285e6d4e2db",
  // Base bridge
  "0x4200000000000000000000000000000000000010",
  // Arbitrum bridges
  "0x5288c571Fd7aD117beA99bF60FE0846C4E84F933",
  "0x09e9222E96E7B4AE2a407B98d48e330053351EEe",
  "0x6c411aD3E74De3E7Bd422b94A27770f5B86C623B",
];

for (const addr of bridgeAddressList) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(addr)) {
    throw new Error(`Invalid bridge address format: ${addr}`);
  }
}

/**
 * Fetches transaction history for an address using the Etherscan V2 API.
 * The API key is read from ETHERSCAN_API_KEY. Chain IDs: 1 (Ethereum), 8453 (Base), 42161 (Arbitrum).
 * Returns an empty array when the API returns status "0" with message "No transactions found".
 * For any other status "0" response, throws an error indicating the chain is unavailable.
 */
async function fetchTxHistory(chain: Chain, address: string): Promise<TxInfo[]> {
  const apiKey = process.env.ETHERSCAN_API_KEY;
  if (!apiKey) throw new Error("source not configured: ETHERSCAN_API_KEY");
  const chainIdMap: Record<Chain, number> = {
    ethereum: 1,
    base: 8453,
    arbitrum: 42161,
  };
  const chainId = chainIdMap[chain];
  const url = `https://api.etherscan.io/v2/api?chainid=${chainId}&module=account&action=txlist&address=${address}&page=1&offset=1000&sort=asc&apikey=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Etherscan request failed: ${response.status} ${response.statusText}`);
  }
  const data = await response.json();
  // Expected shape: { status: "1" | "0", message: string, result: [...] }
  if (data.status === "0") {
    if (data.message && data.message.toLowerCase().includes("no transactions found")) {
      return [];
    }
    throw new Error(`Etherscan unavailable for chain ${chain}: ${data.message}`);
  }
  const txs: TxInfo[] = data.result.map((tx: any) => {
    return {
      hash: tx.hash,
      blockNumber: Number(tx.blockNumber),
      timestamp: Number(tx.timeStamp),
      to: tx.to ? tx.to.toLowerCase() : null,
      from: tx.from.toLowerCase(),
      value: tx.value,
    } as TxInfo;
  });
  return txs;
}

/**
 * Gathers activity data for a single chain.
 * If the chain is unavailable, the returned ChainData will have unavailable=true and zero counts.
 */
async function gatherChainData(chain: Chain, address: string): Promise<ChainData> {
  let txs: TxInfo[] = [];
  try {
    txs = await fetchTxHistory(chain, address);
  } catch (e) {
    // Remove any sensitive info from the error message
    let msg = e instanceof Error ? e.message : String(e);
    const apiKey = process.env.ETHERSCAN_API_KEY || "";
    msg = msg.replace(new RegExp(apiKey, "g"), "[REDACTED]");
    msg = msg.replace(/https?:\/\/\S+/g, "[REDACTED]");
    return {
      chain,
      totalTxCount: 0,
      firstTxDate: null,
      lastTxDate: null,
      uniqueContracts: new Set(),
      bridgeInteractions: new Set(),
      hasReachedLimit: false,
      unavailable: true,
      unavailableReason: msg,
    };
  }

  const totalTxCount = txs.length;
  const timestamps = txs.map(t => t.timestamp);
  const firstTxDate = timestamps.length ? new Date(Math.min(...timestamps) * 1000).toISOString() : null;
  const lastTxDate = timestamps.length ? new Date(Math.max(...timestamps) * 1000).toISOString() : null;

  const uniqueContracts = new Set<string>();
  const bridgeInteractions = new Set<string>();

  const knownBridges: Set<string> = (() => {
    const ethSet = new Set([
      "0x3154Cf16ccdb4C6d922629664174b904d80F2C35",
      "0x49048044D57e1C92A77f79988d21Fa8fAF74E97e",
      "0x4Dbd4fc535Ac27206064B68FfCf827b0A60BAB3f",
      "0x72Ce9c846789fdB6fC1f34aC4AD25Dd9ef7031ef",
      "0xa3A7B6F88361F48403514059F1F16C8E78d60EeC",
      "0xd92023E9d9911199a6711321D1277285e6d4e2db",
    ]);
    const baseSet = new Set(["0x4200000000000000000000000000000000000010"]);
    const arbSet = new Set([
      "0x5288c571Fd7aD117beA99bF60FE0846C4E84F933",
      "0x09e9222E96E7B4AE2a407B98d48e330053351EEe",
      "0x6c411aD3E74De3E7Bd422b94A27770f5B86C623B",
    ]);
    return { ethereum: ethSet, base: baseSet, arbitrum: arbSet }[chain];
  })();

  // Convert bridge set to lowercase for comparison with tx.to values
  const lowerBridgeSet = new Set(Array.from(knownBridges).map(a => a.toLowerCase()));

  for (const tx of txs) {
    if (tx.to) {
      uniqueContracts.add(tx.to);
      if (lowerBridgeSet.has(tx.to)) bridgeInteractions.add(tx.to);
    }
  }

  return {
    chain,
    totalTxCount,
    firstTxDate,
    lastTxDate,
    uniqueContracts,
    bridgeInteractions,
    hasReachedLimit: totalTxCount >= 1000,
    unavailable: false,
  };
}

/**
 * Main entry point used by method.ts.
 * Returns a structured object containing activity data for the three supported chains.
 */
export async function fetchData(request: string): Promise<Data> {
  const address = extractAddress(request);
  const chains: Record<Chain, ChainData> = {
    ethereum: await gatherChainData("ethereum", address),
    base: await gatherChainData("base", address),
    arbitrum: await gatherChainData("arbitrum", address),
  };
  return { address, fetchedAt: new Date().toISOString(), chains };
}
