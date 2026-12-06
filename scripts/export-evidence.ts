import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { getDb } from "../src/lib/db";
import * as schema from "../src/lib/db/schema";
import { canonicalBundleHash, type EvidenceBundleV1 } from "../src/lib/evidence/bundle";
import type { NeonDB } from "../src/lib/repositories/types";
import { loadDotEnv } from "./lib/dotenv";

// Committed evidence copies (plan Task 29): `pnpm tsx
// scripts/export-evidence.ts` writes every published claim's newest bundle
// to `evidence/public/{claimId}.json` — the repo-committed pinned bundle
// README §11 promises — and asserts each file's `bundleHash` matches the
// stored row (the chain never exports bytes its hash does not name).

/** One published claim's head bundle, as the DB stores it. */
export type PublishedBundleRow = {
  claimId: string;
  bundleJson: EvidenceBundleV1;
  bundleHash: string;
};

/**
 * Write one committed copy per published claim into `outDir`, asserting
 * each row's bundle bytes hash to its stored `bundleHash`. Returns the
 * written file paths, ordered by claim id.
 */
export async function exportEvidence(
  source: () => Promise<PublishedBundleRow[]>,
  outDir: string,
): Promise<string[]> {
  const rows = (await source()).toSorted((a, b) => a.claimId.localeCompare(b.claimId));
  const written: string[] = [];
  for (const row of rows) {
    const actual = canonicalBundleHash(row.bundleJson);
    if (actual !== row.bundleHash) {
      throw new Error(
        `evidence bundle for ${row.claimId} hashes to ${actual}, not the stored ${row.bundleHash} — refusing to export`,
      );
    }
    const file = path.join(outDir, `${row.claimId}.json`);
    writeFileSync(file, `${JSON.stringify(row.bundleJson, null, 2)}\n`, "utf8");
    written.push(file);
  }
  return written;
}

/**
 * The production source: each claim that has a publication, at its newest
 * publication version's bundle. A publication naming a missing bundle
 * hash is a loud failure — the chain is broken, not silently truncated.
 */
export function latestPublishedBundles(db: NeonDB): () => Promise<PublishedBundleRow[]> {
  return async () => {
    const publications = await db.select().from(schema.publications);
    const headHash = new Map<string, string>();
    const headVersion = new Map<string, number>();
    for (const publication of publications) {
      const current = headVersion.get(publication.claimId);
      if (current === undefined || publication.version > current) {
        headHash.set(publication.claimId, publication.evidenceBundleHash);
        headVersion.set(publication.claimId, publication.version);
      }
    }
    const bundles = await db.select().from(schema.evidenceBundles);
    const byHash = new Map(bundles.map((row) => [row.bundleHash, row]));
    const rows: PublishedBundleRow[] = [];
    for (const [claimId, bundleHash] of [...headHash].sort()) {
      const row = byHash.get(bundleHash);
      if (row === undefined || row.claimId !== claimId) {
        throw new Error(
          `publication for ${claimId} names bundle ${bundleHash}, which evidence_bundles does not store for that claim`,
        );
      }
      rows.push({ claimId, bundleJson: row.bundleJson as EvidenceBundleV1, bundleHash });
    }
    return rows;
  };
}

async function main(outDir: string): Promise<string[]> {
  return exportEvidence(latestPublishedBundles(getDb()), outDir);
}

const isDirectInvocation =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectInvocation) {
  loadDotEnv(`${fileURLToPath(new URL("..", import.meta.url))}/.env`);
  const outDir = path.join(fileURLToPath(new URL("..", import.meta.url)), "evidence", "public");
  mkdirSync(outDir, { recursive: true });
  main(outDir)
    .then((files) => {
      process.stdout.write(`exported ${files.length} bundle(s):\n${files.join("\n")}\n`);
    })
    .catch((error: unknown) => {
      process.stderr.write(
        `export-evidence failed: ${error instanceof Error ? error.message : String(error)}\n`,
      );
      process.exitCode = 1;
    });
}
