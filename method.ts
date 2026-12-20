/*
 * METHOD - the heart of your agent: what it does with the data.
 * Implements the audit described in the design: extracts activity metrics for each
 * supported chain, computes months active, diversity, bridge usage, maps them to
 * weights and produces a readiness score (0-100). The result is a Findings object
 * that the report module renders.
 */
import { fetchData, type Chain, type ChainData } from "./data.js";
import { render, type Findings } from "./report.js";

/**
 * Helper: calculate months between two ISO dates (inclusive). Returns 0 if either
 * date is missing.
 */
function monthsActive(first: string | null, last: string | null): number {
  if (!first || !last) return 0;
  const start = new Date(first);
  const end = new Date(last);
  const years = end.getUTCFullYear() - start.getUTCFullYear();
  const months = end.getUTCMonth() - start.getUTCMonth();
  // Add 1 to count the starting month as active.
  return years * 12 + months + 1;
}

/**
 * Helper: compute a simple diversity score for a chain.
 * Diversity = unique contracts interacted with / total tx count (capped at 1).
 */
function diversityScore(chainData: ChainData): number {
  if (chainData.totalTxCount === 0) return 0;
  const ratio = chainData.uniqueContracts.size / chainData.totalTxCount;
  return Math.min(ratio, 1);
}

/**
 * Helper: bridge usage score - 1 if at least one known bridge interaction, else 0.
 */
function bridgeScore(chainData: ChainData): number {
  return chainData.bridgeInteractions.size > 0 ? 1 : 0;
}

/**
 * Compute the overall readiness score (0-100).
 * We use three weighted components per chain:
 *   - months active (weight 0.4)
 *   - diversity (weight 0.4)
 *   - bridge usage (weight 0.2)
 * Each component is normalised to 0-1 before weighting. The chain scores are then
 * averaged across the available chains.
 */
function computeScore(data: Record<Chain, ChainData>): number {
  const weights = { months: 0.4, diversity: 0.4, bridge: 0.2 };
  const maxMonths = 12; // cap months at 12 for normalisation

  const chainScores = Object.values(data).map(chain => {
    const months = Math.min(monthsActive(chain.firstTxDate, chain.lastTxDate) / maxMonths, 1);
    const div = diversityScore(chain);
    const bridge = bridgeScore(chain);
    return months * weights.months + div * weights.diversity + bridge * weights.bridge;
  });

  const avg = chainScores.reduce((a, b) => a + b, 0) / chainScores.length;
  return Math.round(avg * 100);
}

/**
 * Build human-readable findings from the raw data.
 */
function buildFindings(raw: Awaited<ReturnType<typeof fetchData>>): Findings {
  const { address, fetchedAt, chains } = raw;
  const points: string[] = [];
  const evidence: string[] = [];

  // Determine which chains are usable for scoring.
  const availableChains = (Object.keys(chains) as Chain[]).filter(
    chain => !chains[chain].unavailable
  );

  // If we have at least one available chain, compute score.
  if (availableChains.length > 0) {
    const scoreData = {} as Record<Chain, ChainData>;
    for (const chain of availableChains) {
      scoreData[chain] = chains[chain];
    }
    const score = computeScore(scoreData);
    if (availableChains.length < 3) {
      points.push(`Readiness score for ${address}: ${score}/100 (based on ${availableChains.length} of 3 chains)`);
    } else {
      points.push(`Readiness score for ${address}: ${score}/100`);
    }
    evidence.push(`Data fetched at ${fetchedAt}`);

    // Detail per available chain.
    for (const chain of availableChains) {
      const cd = chains[chain];
      const months = monthsActive(cd.firstTxDate, cd.lastTxDate);
      const div = (diversityScore(cd) * 100).toFixed(0);
      const bridge = cd.bridgeInteractions.size > 0 ? "yes" : "no";
      points.push(`${chain.charAt(0).toUpperCase() + chain.slice(1)}: ${months} month(s) active, diversity ${div}%, bridge used: ${bridge}`);
      evidence.push(
        `${chain}: ${cd.totalTxCount} txs, first ${cd.firstTxDate ?? "-"}, last ${cd.lastTxDate ?? "-"}, ${cd.uniqueContracts.size} unique contracts, ${cd.bridgeInteractions.size} bridge interactions`
      );
      if (cd.hasReachedLimit) {
        points.push(`${chain.charAt(0).toUpperCase() + chain.slice(1)}: only the first 1000 transactions were read, so months active and last activity may be understated.`);
      }
    }

    // Suggest actions based on gaps.
    const actions: string[] = [];
    if (score < 70) {
      if (availableChains.some(c => chains[c].bridgeInteractions.size === 0)) {
        actions.push("Interact with a known bridge on each chain to demonstrate cross-chain activity.");
      }
      if (availableChains.some(c => chains[c].totalTxCount < 5)) {
        actions.push("Increase transaction count; aim for at least 5 txs per chain.");
      }
      if (availableChains.some(c => diversityScore(chains[c]) < 0.3)) {
        actions.push("Interact with a broader set of contracts to improve diversity.");
      }
    }
    if (actions.length) {
      points.push("Suggested actions:");
      actions.slice(0, 3).forEach(a => points.push(`- ${a}`));
    } else {
      points.push("No gaps flagged by the rules above.");
    }
  } else {
    // No chain data available.
    points.push("Score could not be computed: no chain data available");
    evidence.push(`Data fetched at ${fetchedAt}`);
  }

  // Add messages for unavailable chains.
  for (const chain of Object.keys(chains) as Chain[]) {
    const cd = chains[chain];
    if (cd.unavailable) {
      const reason = cd.unavailableReason ?? "unknown reason";
      points.push(`${chain.charAt(0).toUpperCase() + chain.slice(1)}: data unavailable (${reason})`);
    }
  }

  // Final evidence note.
  evidence.push("The score is a heuristic and not an official airdrop eligibility check.");

  return { title: "Tracecheck Audit", points, evidence, data: raw };
}

/**
 * Public entry point used by the agent runtime.
 */
export async function run(request: string): Promise<string> {
  const raw = await fetchData(request);
  const findings = buildFindings(raw);
  return render(findings);
}
