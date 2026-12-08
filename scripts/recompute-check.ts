import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path, { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { EvidenceBundleV1 } from "../src/lib/evidence/bundle";
import type { RecomputedHeadlines } from "../src/lib/evidence/recompute";
import { recomputeHeadlines } from "../src/lib/evidence/recompute";

// PRD DoD, independent recompute (plan Task 45): load the committed pinned
// bundle, re-derive the §8 headline outputs with `recomputeHeadlines` —
// which shares nothing with the formula's own derivation — and deep-equal
// the result against the bundle's `computed` block. Any difference fails
// the check and is named, never hidden. The script writes the submission
// evidence file `evidence/submission/verification.json`; the production
// connection never appears here — the bundle is read from the repo tree.

/** Field-level tolerance: the published test contract uses `Number.EPSILON`. */
const EPSILON = Number.EPSILON;

export type RecomputeCheckResult = {
  claimId: string;
  matched: boolean;
  checkedAt: string;
  /** Empty when matched; otherwise one entry per diverging headline. */
  mismatches: string[];
};

const HEADLINES: {
  recomputed: keyof RecomputedHeadlines;
  published: keyof EvidenceBundleV1["computed"];
}[] = [
  { recomputed: "divergence", published: "currentDivergence" },
  { recomputed: "medianDivergence", published: "medianDivergence" },
  { recomputed: "mad", published: "mad" },
  { recomputed: "robustScore", published: "robustScore" },
  { recomputed: "excess", published: "excessDivergence" },
];

/**
 * Recompute the bundle's headline outputs and deep-equal them against its
 * `computed` block. Pure over the bundle — the caller decides where the
 * bytes came from (repo file, DB row, tampered copy).
 */
export function checkBundle(bundle: EvidenceBundleV1): RecomputeCheckResult {
  const recomputed = recomputeHeadlines(bundle);
  const mismatches: string[] = [];
  for (const { recomputed: rk, published: pk } of HEADLINES) {
    const got = recomputed[rk];
    const want = bundle.computed[pk] as number;
    if (Math.abs(got - want) > EPSILON) {
      mismatches.push(`${rk}: recomputed ${got} vs published ${want}`);
    }
  }
  if (recomputed.sign !== (bundle.claim.sign === "positive" ? 1 : -1)) {
    mismatches.push(
      `sign: recomputed ${recomputed.sign} vs published ${bundle.claim.sign}`,
    );
  }
  return {
    claimId: bundle.claim.claimId,
    matched: mismatches.length === 0,
    checkedAt: new Date().toISOString(),
    mismatches,
  };
}

/** Parse a bundle file, run the check, and return the result. */
export function checkBundleFile(bundlePath: string): RecomputeCheckResult {
  const raw = JSON.parse(readFileSync(bundlePath, "utf8")) as EvidenceBundleV1;
  return checkBundle(raw);
}

/**
 * Write `verification.json` ({ claimId, matched, checkedAt }) into `outDir`,
 * creating it when absent. Throws when the check fails — submission
 * evidence is never written from a failed recompute.
 */
export function writeVerification(
  result: RecomputeCheckResult,
  outDir: string,
): string {
  if (!result.matched) {
    throw new Error(
      `recompute check FAILED for ${result.claimId}: ${result.mismatches.join("; ")}`,
    );
  }
  mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "verification.json");
  writeFileSync(
    outPath,
    `${JSON.stringify(
      {
        claimId: result.claimId,
        matched: result.matched,
        checkedAt: result.checkedAt,
      },
      null,
      2,
    )}\n`,
  );
  return outPath;
}

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

const isDirectInvocation =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectInvocation) {
  const bundlePath =
    process.argv[2] ?? path.join(repoRoot, "evidence/public/seed-demo-001.json");
  const outDir = process.argv[3] ?? path.join(repoRoot, "evidence/submission");
  try {
    const result = checkBundleFile(bundlePath);
    if (!result.matched) {
      process.stderr.write(
        `recompute check FAILED for ${result.claimId}: ${result.mismatches.join("; ")}\n`,
      );
      process.exitCode = 1;
    } else {
      const outPath = writeVerification(result, outDir);
      process.stdout.write(
        `${JSON.stringify({ ...result, verification: outPath }, null, 2)}\n`,
      );
    }
  } catch (error: unknown) {
    process.stderr.write(
      `recompute-check failed: ${error instanceof Error ? error.message : String(error)}\n`,
    );
    process.exitCode = 1;
  }
}
