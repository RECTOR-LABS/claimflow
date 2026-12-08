import { describe, expect, it } from "vitest";
import {
  buildCycleEvidence,
  isSnapshotOriginCycle,
  type CycleEventRow,
} from "../../scripts/cycle-evidence";

// Cycle-evidence DoD measurement (final-review fix wave): the
// "consecutive hourly clean cycles" run is measured over the SNAPSHOT-
// origin sequence, not raw array adjacency. Production interleaves other
// cycles with the hourly snapshot fires; an adjacency gap check resets the
// run whenever such a cycle lands between two snapshot fires, making the
// PRD DoD (≥ 3 consecutive scheduled hourly cycles) unreachable by
// construction. Attribution, documented in the note field: discovery:/
// revision: prefixes are the data discriminator; the */15 usage poll
// records no usage_events rows; remaining cycle_ cycles count only when
// they started on the hourly cadence (±9 min of the :05 fire). Clean/
// broken semantics are untouched — a broken publication still resets the
// run, exactly as reviewed.

function events(cycleId: string, startedAt: string, count: number, ok = true): CycleEventRow[] {
  const start = Date.parse(startedAt);
  return Array.from({ length: count }, (_, i) => ({
    cycleId,
    provider: "coingecko",
    endpoint: `/probe-${i}`,
    ok: ok || i > 0, // not-ok events are informational only
    at: new Date(start + i * 1000).toISOString(),
  }));
}

function snapshotCycle(id: string, hour: number, minute = 5, count = 10): CycleEventRow[] {
  // Anchored to 2026-12-08 UTC so minute-of-hour math is deterministic.
  const base = Date.UTC(2026, 11, 8, hour, minute, 44);
  return events(`cycle_${new Date(base).toISOString()}`, new Date(base).toISOString(), count);
}

function usageCycle(hour: number, minute: number): CycleEventRow[] {
  const base = Date.UTC(2026, 11, 8, hour, minute, 54);
  const id = `cycle_${new Date(base).toISOString()}`;
  return events(id, new Date(base).toISOString(), 2, false);
}

describe("isSnapshotOriginCycle", () => {
  it("excludes other jobs' tagged cycles outright", () => {
    expect(isSnapshotOriginCycle("discovery:2026-12-08T17:17:00Z", "2026-12-08T17:17:00.000Z")).toBe(false);
    expect(isSnapshotOriginCycle("revision:2026-12-08T17:35:00Z", "2026-12-08T17:35:00.000Z")).toBe(false);
  });

  it("attributes cycle_ cycles by hourly cadence, not by shape alone", () => {
    // On the hourly fire (:05 ±9 min).
    expect(isSnapshotOriginCycle("cycle_a", "2026-12-08T21:05:44.357Z")).toBe(true);
    expect(isSnapshotOriginCycle("cycle_a", "2026-12-08T21:00:44.357Z")).toBe(true);
    expect(isSnapshotOriginCycle("cycle_a", "2026-12-08T21:13:59.000Z")).toBe(true);
    expect(isSnapshotOriginCycle("cycle_a", "2026-12-08T21:56:00.000Z")).toBe(true);
    // Off-cadence: usage-cadence and manual runs do not count, even with
    // snapshot-shaped payloads and exact-hourly gaps.
    expect(isSnapshotOriginCycle("cycle_a", "2026-12-08T21:28:54.858Z")).toBe(false);
    expect(isSnapshotOriginCycle("cycle_a", "2026-12-08T21:32:00.904Z")).toBe(false);
    expect(isSnapshotOriginCycle("cycle_a", "2026-12-08T21:15:00.000Z")).toBe(false);
  });
});

describe("buildCycleEvidence consecutive-run measurement", () => {
  it("production 7-cycle pattern: interleaved usage cycles do not reset the run", () => {
    // The shape the fix-wave production data showed: four legacy off-cadence
    // cycles, one clean 21:05 snapshot, two interleaved usage-cadence
    // cycles between it and the next hourly fire.
    const legacy = [
      ...snapshotCycle("legacy-1", 3, 30),
      ...snapshotCycle("legacy-2", 3, 36),
      ...snapshotCycle("legacy-3", 4, 28),
      ...snapshotCycle("legacy-4", 4, 32),
    ];
    const seven = [
      ...legacy,
      ...snapshotCycle("snap-21", 21),
      ...usageCycle(21, 28),
      ...usageCycle(21, 32),
    ];

    const report = buildCycleEvidence(seven, [], [], "2026-12-08T22:00:00.000Z");
    // The 21:05 snapshot is the only on-cadence run start: legacy cycles
    // are sparse (days apart) and the usage cycles are excluded.
    expect(report.consecutiveClean).toBe(1);
    expect(report.complete).toBe(false);
    // Four legacy off-cadence cycles + two usage-cadence cycles excluded.
    expect(report.note).toContain("6 non-snapshot-cadence cycle(s) excluded");
  });

  it("the run extends through interleaved usage cycles and reaches the DoD", () => {
    const rows = [
      ...snapshotCycle("snap-21", 21),
      ...usageCycle(21, 28),
      ...usageCycle(21, 32),
      ...snapshotCycle("snap-22", 22),
      ...snapshotCycle("snap-23", 23),
    ];

    const report = buildCycleEvidence(rows, [], [], "2026-12-09T00:00:00.000Z");
    // 21:05 → 22:05 → 23:05: three consecutive clean hourly snapshots with
    // usage-cadence cycles interleaved between — the gaps are measured
    // snapshot-to-snapshot, so the DoD is reachable while other jobs fire.
    expect(report.consecutiveClean).toBe(3);
    expect(report.complete).toBe(true);
    expect(report.note).toContain("PRD DoD met");
    expect(report.note).toContain("2 non-snapshot-cadence cycle(s) excluded");
  });

  it("a dirty snapshot still resets the run", () => {
    const brokenBundle = [{ claimId: "seed-demo-001", bundleHash: "stale-hash" }];
    const publication = [
      {
        claimId: "seed-demo-001",
        evidenceBundleHash: "live-hash",
        createdAt: "2026-12-08T22:20:00.000Z",
      },
    ];
    const rows = [
      ...snapshotCycle("snap-21", 21),
      ...snapshotCycle("snap-22", 22),
      ...snapshotCycle("snap-23", 23),
    ];

    const report = buildCycleEvidence(rows, publication, brokenBundle, "2026-12-09T00:00:00.000Z");
    // The 22:05 window owns the broken publication; the run cannot cross it.
    expect(report.consecutiveClean).toBe(1);
    expect(report.complete).toBe(false);
    expect(report.note).toContain("partial publication detected");
  });

  it("a broken publication inside an EXCLUDED cycle's window surfaces on the enclosing snapshot", () => {
    // The re-review finding: a discovery: cycle at 22:17 (excluded from the
    // run sequence) owns no window — its broken publication must attribute
    // to the enclosing 22:05 snapshot, not vanish into the excluded cycle.
    const brokenBundle = [{ claimId: "seed-demo-001", bundleHash: "stale-hash" }];
    const publication = [
      {
        claimId: "seed-demo-001",
        evidenceBundleHash: "live-hash",
        createdAt: "2026-12-08T22:20:00.000Z",
      },
    ];
    const rows = [
      ...snapshotCycle("snap-21", 21),
      ...snapshotCycle("snap-22", 22),
      ...snapshotCycle("snap-23", 23),
      ...events("discovery:2026-12-08T22:17:00.000Z", "2026-12-08T22:17:00.000Z", 2),
    ];

    const report = buildCycleEvidence(rows, publication, brokenBundle, "2026-12-09T00:00:00.000Z");
    expect(report.consecutiveClean).toBe(1);
    expect(report.complete).toBe(false);
    const totalBroken = report.cycles.reduce((n, c) => n + c.brokenPublications, 0);
    expect(totalBroken).toBe(1);
    expect(report.note).toContain("partial publication detected");
    expect(report.note).not.toContain("PRD DoD met");
    // The excluded cycle itself stays publication-free; dirt landed on the
    // enclosing snapshot.
    const dirty = report.cycles.find((c) => c.brokenPublications > 0)!;
    expect(dirty.cycleId.startsWith("cycle_")).toBe(true);
  });

  it("a run that reached 3 does not report complete while any publication is broken", () => {
    // Broken publication inside an excluded cycle at the END of the ledger
    // (after the last snapshot fired, before generatedAt) — the run over
    // clean snapshots reaches 3, but totalBroken > 0 must hold the DoD.
    const brokenBundle = [{ claimId: "seed-demo-001", bundleHash: "stale-hash" }];
    const publication = [
      {
        claimId: "seed-demo-001",
        evidenceBundleHash: "live-hash",
        createdAt: "2026-12-08T23:40:00.000Z",
      },
    ];
    const rows = [
      ...snapshotCycle("snap-21", 21),
      ...snapshotCycle("snap-22", 22),
      ...snapshotCycle("snap-23", 23),
      ...events("revision:2026-12-08T23:35:00.000Z", "2026-12-08T23:35:00.000Z", 2),
    ];

    const report = buildCycleEvidence(rows, publication, brokenBundle, "2026-12-08T23:50:00.000Z");
    // The trailing excluded cycle's window rolls into the last snapshot's
    // window, so 23:05 reads dirty (run 2) — and either way complete must
    // be false while a publication is broken.
    expect(report.consecutiveClean).toBe(2);
    expect(report.complete).toBe(false);
    expect(report.note).toContain("partial publication detected");
  });

  it("an exact-hourly-gap non-snapshot cycle never counts toward the run", () => {
    // 60-minute gap from the 21:05 snapshot, but it fired at :20 — not the
    // scheduled hourly fire, so it is excluded however clean it is.
    const rows = [
      ...snapshotCycle("snap-21", 21),
      ...snapshotCycle("snap-22", 22),
      ...snapshotCycle("snap-23", 23),
      ...events("cycle_off", "2026-12-08T21:20:00.000Z", 10),
    ];

    const report = buildCycleEvidence(rows, [], [], "2026-12-09T00:00:00.000Z");
    expect(report.consecutiveClean).toBe(3);
    expect(report.note).toContain("1 non-snapshot-cadence cycle(s) excluded");
  });
});
