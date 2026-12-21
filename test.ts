/*
 * TEST · runs your method on a real example, without Elyra.
 * Run it with: npm test
 * This file now runs the audit on two realistic wallet addresses and prints the
 * resulting Markdown report to the console. It also checks that the report
 * contains the required elements and reports PASS/FAIL for each check.
 */
import { run } from "./method.js";

// Helper to evaluate a single report against the required checks
function evaluateReport(report: string, address: string): { passed: number; failed: number } {
  let passed = 0;
  let failed = 0;

  // 1. Contains the main header
  if (/##\s+Tracecheck\s+Audit/.test(report)) {
    console.log("PASS: contains main header");
    passed++;
  } else {
    console.log("FAIL: missing main header");
    failed++;
  }

  // 2. Contains a readiness score line for the address or a fallback message
  const scoreRegex = new RegExp(`Readiness score for ${address}: (\\d{1,3})/100`);
  if (scoreRegex.test(report) || /Score could not be computed/.test(report)) {
    console.log("PASS: contains score line or fallback");
    passed++;
  } else {
    console.log("FAIL: missing score line");
    failed++;
  }

  // 3. Does not contain undefined, NaN or [object
  if (!/undefined|NaN|\[object/.test(report)) {
    console.log("PASS: no undefined/NaN/[object");
    passed++;
  } else {
    console.log("FAIL: contains undefined/NaN/[object");
    failed++;
  }

  // 4. Contains the word "heuristic"
  if (/heuristic/.test(report)) {
    console.log("PASS: contains 'heuristic'");
    passed++;
  } else {
    console.log("FAIL: missing 'heuristic'");
    failed++;
  }

  // 5. Does not expose the API key when it is set
  const apiKey = process.env.ETHERSCAN_API_KEY;
  if (apiKey && report.includes(apiKey)) {
    console.log("FAIL: report leaks ETHERSCAN_API_KEY");
    failed++;
  } else {
    console.log("PASS: no API key leakage");
    passed++;
  }

  return { passed, failed };
}

(async () => {
  const requests = [
    "Audit wallet 0x4fdaDE509673273D96e2E17b2a6B0B592258EBf2 for airdrop readiness",
    "Review wallet 0x742d35Cc6634C0532925a3b844Bc454e4438f44e and tell me what to improve for airdrop eligibility",
  ];

  let totalPassed = 0;
  let totalFailed = 0;

  for (let i = 0; i < requests.length; i++) {
    const req = requests[i];
    console.log("\n=== Request ===\n", req, "\n--- Result ---\n");
    try {
      const result = await run(req);
      console.log(result);

      // Extract the address from the request string (first 0x... sequence)
      const addressMatch = req.match(/0x[a-fA-F0-9]{40}/);
      const address = addressMatch ? addressMatch[0] : "unknown";

      const { passed, failed } = evaluateReport(result, address);
      totalPassed += passed;
      totalFailed += failed;
    } catch (e) {
      console.error("Error running request:", e);
      totalFailed++;
    }

    // Wait 1500 ms before next wallet, except after the last one
    if (i < requests.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }

  console.log(`\nResult: ${totalPassed} passed, ${totalFailed} failed`);
  if (totalFailed > 0) {
    process.exitCode = 1;
  }
})();
