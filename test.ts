/*
 * TEST · runs your method on a real example, without Elyra.
 * Run it with: npm test
 * This file now runs the audit on two realistic wallet addresses and prints the
 * resulting Markdown report to the console.
 */
import { run } from "./method.js";

(async () => {
  const requests = [
    "Audit wallet 0x4fdaDE509673273D96e2E17b2a6B0B592258EBf2 for airdrop readiness",
    "Review wallet 0x742d35Cc6634C0532925a3b844Bc454e4438f44e and give me the top 3 actions to improve airdrop eligibility",
  ];

  for (const req of requests) {
    console.log("\n=== Request ===\n", req, "\n--- Result ---\n");
    try {
      const result = await run(req);
      console.log(result);
    } catch (e) {
      console.error("Error running request:", e);
    }
  }
})();
