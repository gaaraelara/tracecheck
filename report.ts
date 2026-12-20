/*
 * REPORT - what the client receives.
 * Renders the Findings object built by method.ts into a Markdown string:
 * a title, the headline result, the supporting details and the evidence.
 */

export type Findings = {
  title: string;       // e.g. "Tracecheck Audit"
  points: string[];    // first item is the headline (the score line), the rest are details;
                       // lines that start with "- " are rendered as nested list items
  evidence: string[];  // facts that back up the points
  data?: unknown;      // raw data kept for the caller, not included in the report
};

/**
 * Render a Findings object into a Markdown string.
 * The format is:
 *   1. Title
 *   2. Headline (the first point, in bold)
 *   3. Details (the remaining points)
 *   4. Evidence
 */
export function render(f: Findings): string {
  const parts: string[] = [];

  // Title
  parts.push(`## ${f.title}`);

  // Headline
  const [headline, ...details] = f.points ?? [];
  if (headline) parts.push(`**${headline}**`);

  // Details
  if (details.length) {
    parts.push("\n### Details");
    for (const line of details) {
      parts.push(line.startsWith("- ") ? `  ${line}` : `- ${line}`);
    }
  }

  // Evidence
  if (f.evidence && f.evidence.length) {
    parts.push("\n### Evidence");
    f.evidence.forEach(e => parts.push(`- ${e}`));
  }

  return parts.join("\n");
}
