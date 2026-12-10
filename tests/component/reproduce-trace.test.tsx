import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import axe from "axe-core";
import type { AxeResults } from "axe-core";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// jsdom has no 2D context; axe-core probes the canvas for color metrics.
HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

import { ReproduceTrace } from "@/components/landing/reproduce-panel";
import { verifyBundle } from "@/lib/verify/recompute";
import type { EvidenceBundleV1 } from "@/lib/evidence/bundle";

// The done-state of the landing reproduce panel — the ✓ rows, the ◐
// record-consistency gate, and the matched summary — rendered over the
// committed seed fixture's real trace, then axe-swept. This is the exact
// markup a visitor sees when the verification route answers 200.

const REPO_BUNDLE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../evidence/public/seed-demo-001.json",
);

const trace = verifyBundle(
  JSON.parse(readFileSync(REPO_BUNDLE, "utf8")) as EvidenceBundleV1,
);

afterEach(cleanup);

async function axeSerious(container: HTMLElement): Promise<AxeResults["violations"]> {
  const { promise, resolve, reject } = Promise.withResolvers<AxeResults>();
  axe.run(container, { resultTypes: ["violations"] }, (err, r) =>
    err ? reject(err) : resolve(r),
  );
  const results = await promise;
  return results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
}

describe("ReproduceTrace (panel done state)", () => {
  it("renders every recomputed row with published vs recomputed", () => {
    render(<ReproduceTrace trace={trace} />);
    expect(screen.getByText(/Current divergence vs peer median/).textContent).toContain(
      "8.14%",
    );
    expect(screen.getByText(/published 8\.14%/).textContent).toBeDefined();
    expect(
      screen.getByText(/Every recomputed value matches the published record\./),
    ).toBeTruthy();
  });

  it("marks the persistence gate as record-consistency, not a recomputation", () => {
    render(<ReproduceTrace trace={trace} />);
    expect(
      screen.getByText(/Gate — Persistent \(published record\)/).textContent,
    ).toContain("3 same-sign snapshots ≥ 5 min apart");
    expect(
      screen.getByText(/intra-hour snapshots are not derivable/).textContent,
    ).toContain("published record");
    expect(screen.getByLabelText("record-consistency check")).toBeTruthy();
  });

  it("renders a mismatch honestly when a published value diverges", () => {
    const drifted = {
      ...trace,
      matched: false,
      rows: trace.rows.map((r) =>
        r.field === "Robust score (not a probability)"
          ? { ...r, match: false, published: "12.28" }
          : r,
      ),
    };
    render(<ReproduceTrace trace={drifted} />);
    expect(
      screen.getByText(/does not match the published record/).textContent,
    ).toContain("must not be trusted");
  });

  it("passes axe with zero critical or serious violations", async () => {
    const { container } = render(<ReproduceTrace trace={trace} />);
    expect(await axeSerious(container)).toEqual([]);
  });
});
