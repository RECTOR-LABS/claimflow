import { expect, it } from "vitest";
import {
  formatAge,
  formatBaseHour,
  formatPct,
  formatRobustScore,
  formatUsd,
} from "@/lib/format";

// Display formatters (SPEC-FE §4): pure, locale-pinned, deterministic — the
// same number always renders the same string, so published prose can
// string-match computed JSON.

it("formatPct renders 2 decimal places", () => {
  expect(formatPct(0.012345)).toBe("1.23%");
  expect(formatPct(0)).toBe("0.00%");
  expect(formatPct(-0.005)).toBe("-0.50%");
  expect(formatPct(1)).toBe("100.00%");
});

it("formatRobustScore renders 1 decimal place", () => {
  expect(formatRobustScore(3.26)).toBe("3.3");
  expect(formatRobustScore(0)).toBe("0.0");
  expect(formatRobustScore(-2.44)).toBe("-2.4");
});

it("formatUsd renders compact USD", () => {
  expect(formatUsd(1_234_000_000)).toBe("$1.23B");
  expect(formatUsd(12_400_000)).toBe("$12.4M");
  expect(formatUsd(850)).toBe("$850");
  expect(formatUsd(0)).toBe("$0");
});

it("formatAge renders human ages", () => {
  const from = "2026-12-04T12:00:00.000Z";
  const minute = 60_000;
  const hour = 3_600_000;
  const day = 86_400_000;
  expect(formatAge(from, "2026-12-04T12:23:00.000Z")).toBe("23 min ago");
  expect(formatAge(from, new Date(Date.parse(from) + 45_000).toISOString())).toBe(
    "45s ago",
  );
  expect(formatAge(from, new Date(Date.parse(from) + 59 * minute).toISOString())).toBe(
    "59 min ago",
  );
  expect(formatAge(from, new Date(Date.parse(from) + 90 * minute).toISOString())).toBe(
    "1 h ago",
  );
  expect(formatAge(from, new Date(Date.parse(from) + 23 * hour).toISOString())).toBe(
    "23 h ago",
  );
  expect(formatAge(from, new Date(Date.parse(from) + 25 * hour).toISOString())).toBe(
    "1 d ago",
  );
  expect(formatAge(from, new Date(Date.parse(from) + 3 * day).toISOString())).toBe(
    "3 d ago",
  );
  // A clock running backwards clamps to the present rather than a negative age.
  expect(formatAge(from, new Date(Date.parse(from) - 5_000).toISOString())).toBe(
    "0s ago",
  );
});

it("formatBaseHour renders an epoch-ms pin as a human UTC hour, timezone-independent", () => {
  // Pinned string proves the UTC getters, never the host timezone: the same
  // epoch-ms must render identically in every CI locale.
  expect(formatBaseHour(1796709600000)).toBe("2026-12-08 06:00 UTC");
  // Midnight and single-digit hours pad; a non-hour-aligned pin truncates to
  // the hour label, never shows minutes.
  expect(formatBaseHour(Date.UTC(2026, 0, 3, 0, 0, 0))).toBe("2026-01-03 00:00 UTC");
  expect(formatBaseHour(Date.UTC(2026, 11, 8, 6, 41, 17))).toBe("2026-12-08 06:00 UTC");
});

it("formatBaseHour keeps the plain-hour seed bytes stable", () => {
  expect(formatBaseHour(6)).toBe("6:00 UTC");
  expect(formatBaseHour(14)).toBe("14:00 UTC");
});
