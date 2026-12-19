/*
 * REPORT · what the client receives.
 * The report is a Markdown string that starts with a clear verdict, then
 * lists the key numbers that support that verdict, and finally provides
 * evidence links or snippets that the client can inspect.
 */

export type Findings = {
  title: string;          // e.g. "Airdrop Readiness Audit"
  verdict: string;        // short sentence: "Ready for airdrops" or "Not ready"
  numbers: string[];      // bullet points with the main metrics
  evidence: string[];     // URLs or code snippets that back up the numbers
  data?: unknown;         // optional raw data for debugging
};

/**
 * Helper to evaluate wallet activity consistency.
 * Expects `activity` to be an object where keys are chain names and values are
 * arrays of month strings (e.g. "2023-01"). If any chain has activity in fewer
 * than 3 distinct months, the wallet is considered low‑consistency.
 */
function checkConsistency(activity: Record<string, string[]>): {
  low: boolean;
  months: string[];
} {
  const lowChains: string[] = [];
  const monthsSet = new Set<string>();
  for (const [chain, months] of Object.entries(activity)) {
    const distinct = new Set(months);
    if (distinct.size < 3) {
      lowChains.push(chain);
    }
    distinct.forEach(m => monthsSet.add(m));
  }
  return {
    low: lowChains.length > 0,
    months: Array.from(monthsSet).sort(),
  };
}

/**
 * Render a Findings object into a Markdown string.
 * The format is:
 *   1. Title
 *   2. Verdict
 *   3. Numbers (each on its own line)
 *   4. Evidence (each on its own line)
 */
export function render(f: Findings): string {
  const parts: string[] = [];

  // Title
  parts.push(`## ${f.title}`);

  // Verdict
  parts.push(`**Verdict:** ${f.verdict}`);

  // Consistency check – expects raw activity data under f.data.activity
  if (f.data && typeof f.data === "object" && "activity" in f.data) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const activity = (f.data as any).activity as Record<string, string[]>;
    const { low, months } = checkConsistency(activity);
    if (low) {
      const monthList = months.join(", ");
      f.numbers.push(` Low consistency: active in fewer than 3 months on some chains. Active months: ${monthList}`);
    }
  }

  // Numbers
  if (f.numbers && f.numbers.length) {
    parts.push("\n### Key Metrics");
    f.numbers.forEach(n => parts.push(`- ${n}`));
  }

  // Evidence
  if (f.evidence && f.evidence.length) {
    parts.push("\n### Evidence & Sources");
    f.evidence.forEach(e => parts.push(`- ${e}`));
  }

  // Optional raw data for debugging – hidden from the client but useful for the agent
  if (f.data) {
    parts.push("\n<details>");
    parts.push("<summary>Raw data (debug)</summary>");
    parts.push("\n```json\n" + JSON.stringify(f.data, null, 2) + "\n```\n");
    parts.push("</details>");
  }

  return parts.join("\n");
}
