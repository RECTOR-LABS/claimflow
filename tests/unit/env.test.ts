import { expect, it } from "vitest";
import { editorConfigured, MissingEnvError, optionalEnv, requireEnv } from "@/lib/env";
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

// editorConfigured (final-review fix wave): public boolean only — presence
// of both editor variables, with the session secret required to be usable
// (iron-session fails closed below 32 chars). Placeholder or short values
// count as unconfigured so the palette never links a login that 500s.
const EDITOR_VARS = ["EDITOR_PASSWORD", "EDITOR_SESSION_SECRET"] as const;
const SECRET32 = "a".repeat(32);

it("editorConfigured is true only when both editor variables are usable", () => {
  for (const name of EDITOR_VARS) {
    saved.set(name, process.env[name]);
    setEnv(name, undefined);
  }

  expect(editorConfigured()).toBe(false);

  setEnv("EDITOR_PASSWORD", "correct-horse");
  setEnv("EDITOR_SESSION_SECRET", SECRET32);
  expect(editorConfigured()).toBe(true);

  // iron-session's own floor: a short secret cannot seal a session.
  setEnv("EDITOR_SESSION_SECRET", "[SENSITIVE]");
  expect(editorConfigured()).toBe(false);
  setEnv("EDITOR_SESSION_SECRET", "short-secret");
  expect(editorConfigured()).toBe(false);

  // Missing password is unconfigured even with a good secret.
  setEnv("EDITOR_SESSION_SECRET", SECRET32);
  setEnv("EDITOR_PASSWORD", "");
  expect(editorConfigured()).toBe(false);
});
