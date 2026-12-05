import { expect, it } from "vitest";
import { MissingEnvError, optionalEnv, requireEnv } from "@/lib/env";
import { watchlistConfig } from "@/config/watchlist";

// Server-side environment access (SPEC-BE §14): required variables fail
// closed with an error naming the variable; the watchlist fails closed to
// degraded monitoring when fewer than three members are ratified.

const WATCHLIST_VARS = [
  "WATCHLIST_1_ID",
  "WATCHLIST_2_ID",
  "WATCHLIST_3_ID",
] as const;

const saved = new Map<string, string | undefined>();

for (const name of WATCHLIST_VARS) {
  saved.set(name, process.env[name]);
}

function setEnv(name: string, value: string | undefined): void {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

it.afterEach(() => {
  for (const [name, value] of saved) setEnv(name, value);
});

it("missing variable throws MissingEnvError naming it", () => {
  setEnv("CLAIMFLOW_TEST_REQUIRED", undefined);
  let error: unknown;
  try {
    requireEnv("CLAIMFLOW_TEST_REQUIRED");
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeInstanceOf(MissingEnvError);
  expect(error).toBeInstanceOf(Error);
  const missing = error as MissingEnvError;
  expect(missing.name).toBe("MissingEnvError");
  expect(missing.message).toContain("CLAIMFLOW_TEST_REQUIRED");
});

it("requireEnv and optionalEnv read set values; empty counts as missing", () => {
  setEnv("CLAIMFLOW_TEST_REQUIRED", "picked-value");
  expect(requireEnv("CLAIMFLOW_TEST_REQUIRED")).toBe("picked-value");
  expect(optionalEnv("CLAIMFLOW_TEST_REQUIRED")).toBe("picked-value");

  setEnv("CLAIMFLOW_TEST_REQUIRED", "");
  expect(() => requireEnv("CLAIMFLOW_TEST_REQUIRED")).toThrow(MissingEnvError);
  expect(optionalEnv("CLAIMFLOW_TEST_REQUIRED")).toBeUndefined();

  setEnv("CLAIMFLOW_TEST_REQUIRED", undefined);
  expect(optionalEnv("CLAIMFLOW_TEST_REQUIRED")).toBeUndefined();
});

it("watchlist config fails closed to degraded with zero members", () => {
  for (const name of WATCHLIST_VARS) setEnv(name, undefined);
  const config = watchlistConfig();
  expect(config.degraded).toBe(true);
  expect(config.members).toEqual([]);
});

it("watchlist config keeps ratified slots and flags short lists degraded", () => {
  for (const [index, name] of WATCHLIST_VARS.entries()) {
    setEnv(name, `rwa-${index + 1}`);
  }
  const full = watchlistConfig();
  expect(full.degraded).toBe(false);
  expect(full.members).toEqual([
    { slot: 1, rwaId: "rwa-1" },
    { slot: 2, rwaId: "rwa-2" },
    { slot: 3, rwaId: "rwa-3" },
  ]);

  setEnv("WATCHLIST_2_ID", undefined);
  setEnv("WATCHLIST_3_ID", undefined);
  const single = watchlistConfig();
  expect(single.degraded).toBe(true);
  expect(single.members).toEqual([{ slot: 1, rwaId: "rwa-1" }]);
});
