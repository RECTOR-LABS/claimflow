import { Connection, PublicKey } from "@solana/web3.js";
import { optionalEnv } from "@/lib/env";

// Solana read-only verification contract (SPEC-BE §6, ADR-005): exactly
// two RPC reads per mint — `getAccountInfo` (jsonParsed) then
// `getTokenSupply` — with each response's slot recorded. A null account
// or a non-token owner program ⇒ MINT_VERIFICATION_FAILED; decimals
// disagreement or absence between the mint account and the supply ⇒
// UNIT_UNVERIFIED (§5.1: mismatch or absence never becomes a computed
// number). Only https hosts are contacted, and callers may only pass the
// allowlisted `SOLANA_RPC_URL` host — the single-element allowlist is the
// configured URL itself. RPC/transport failures propagate: provider
// access is operational (G6 stop-and-fix), never a MintCheck status.

export const TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM_ID = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

const TOKEN_PROGRAM_IDS = new Set([TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID]);

export type MintCheckStatus =
  | "OK"
  | "MINT_VERIFICATION_FAILED"
  | "UNIT_UNVERIFIED";

export type MintCheck = {
  mint: string;
  ownerProgram: string | null;
  decimals: number | null;
  supplyRaw: string | null;
  supplyUi: string | null;
  accountSlot: number | null;
  supplySlot: number | null;
  rpcUrlLabel: string;
  status: MintCheckStatus;
  reason?: string;
};

/** Token-2022 `ScaledUiAmount` extension as exposed by the RPC (SPEC-BE §6). */
export type ScaledUiAmount = {
  multiplier: number;
  newMultiplier?: number;
  newMultiplierEffectiveTimestamp?: string;
};

/**
 * Validate the RPC URL before any connection: https-only, and derive the
 * documented provider label from `RPC_URL_LABEL`, falling back to the
 * host string — the label stays distinct from the host (SPEC-BE §6).
 * The host is the single-element allowlist derived from `SOLANA_RPC_URL`;
 * callers construct URLs from that config value only.
 */
export function assertRpcHostAllowed(rpcUrl: string): {
  host: string;
  label: string;
} {
  let url: URL;
  try {
    url = new URL(rpcUrl);
  } catch {
    throw new Error(`Invalid Solana RPC URL: ${rpcUrl}`);
  }
  if (url.protocol !== "https:") {
    throw new Error(
      `Solana RPC must be https-only; got ${url.protocol}//${url.host}`,
    );
  }
  const host = url.hostname;
  return { host, label: optionalEnv("RPC_URL_LABEL") ?? host };
}

/** Coerce a possibly-string or bigint number to a finite number; null otherwise. */
function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "bigint") return value <= Number.MAX_SAFE_INTEGER ? Number(value) : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** A validated object view; null when the value is not an object. */
function asRecord(value: unknown): Record<string, unknown> | null {
  return value != null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

/**
 * Parse the Token-2022 `ScaledUiAmount` extension out of a jsonParsed
 * account-data object (`getAccountInfo`'s `data`). Only fields the RPC
 * exposes are returned — a missing pending multiplier or activation
 * timestamp stays absent, and anything the shape does not carry ⇒ null.
 * The multiplier source of truth for publication remains the xStocks
 * public multiplier endpoint (SPEC-BE §6).
 */
export function parseScaledUiAmount(accountData: unknown): ScaledUiAmount | null {
  const info = asRecord(asRecord(accountData)?.parsed)?.info;
  const extensions = asRecord(info)?.extensions;
  if (!Array.isArray(extensions)) return null;
  const entry = extensions.find((ext): ext is Record<string, unknown> => {
    const record = asRecord(ext);
    return (
      record !== null &&
      typeof record.extension === "string" &&
      record.extension.toLowerCase() === "scaleduiamountconfig" &&
      record.state != null
    );
  });
  if (entry === undefined) return null;
  const state = asRecord(entry.state);
  if (state === null) return null;
  const multiplier = asFiniteNumber(state.multiplier);
  if (multiplier === null) return null; // unusable multiplier: no invented default
  const parsed: ScaledUiAmount = { multiplier };
  const newMultiplier = asFiniteNumber(state.newMultiplier);
  if (newMultiplier !== null) parsed.newMultiplier = newMultiplier;
  const timestamp = state.newMultiplierEffectiveTimestamp;
  if (timestamp !== undefined && timestamp !== null) {
    parsed.newMultiplierEffectiveTimestamp = String(timestamp);
  }
  return parsed;
}

/**
 * Verify a mint read-only (SPEC-BE §6): existence, owner program, mint
 * decimals, supply — with `getAccountInfo`'s slot in `accountSlot` and
 * `getTokenSupply`'s in `supplySlot`. Records the RPC label for every
 * documented call.
 */
export async function verifyMint(
  mint: string,
  rpcUrl: string,
  opts?: { fetchImpl?: typeof fetch },
): Promise<MintCheck> {
  const { label } = assertRpcHostAllowed(rpcUrl);
  const connection = new Connection(rpcUrl, { fetch: opts?.fetchImpl });

  let accountSlot: number | null = null;
  let supplySlot: number | null = null;
  let ownerProgram: string | null = null;
  let mintDecimals: number | null = null;
  let supplyRaw: string | null = null;
  let supplyUi: string | null = null;
  let supplyDecimals: number | null = null;

  const account = await connection.getParsedAccountInfo(new PublicKey(mint));
  accountSlot = Number(account.context.slot);

  const value = account.value;
  if (value === null) {
    return {
      mint,
      ownerProgram: null,
      decimals: null,
      supplyRaw: null,
      supplyUi: null,
      accountSlot,
      supplySlot: null,
      rpcUrlLabel: label,
      status: "MINT_VERIFICATION_FAILED",
      reason: "mint account not found on the configured RPC",
    };
  }
  ownerProgram = value.owner.toBase58();
  if (!TOKEN_PROGRAM_IDS.has(ownerProgram)) {
    return {
      mint,
      ownerProgram,
      decimals: null,
      supplyRaw: null,
      supplyUi: null,
      accountSlot,
      supplySlot: null,
      rpcUrlLabel: label,
      status: "MINT_VERIFICATION_FAILED",
      reason: `owner program ${ownerProgram} is neither SPL Token nor Token-2022`,
    };
  }

  const info = asRecord(asRecord(value.data)?.parsed)?.info;
  mintDecimals = asFiniteNumber(asRecord(info)?.decimals);

  const supply = await connection.getTokenSupply(new PublicKey(mint));
  supplySlot = Number(supply.context.slot);
  const supplyValue = supply.value;
  if (supplyValue != null) {
    supplyRaw = typeof supplyValue.amount === "string" ? supplyValue.amount : null;
    supplyUi =
      typeof supplyValue.uiAmountString === "string"
        ? supplyValue.uiAmountString
        : null;
    supplyDecimals = asFiniteNumber(supplyValue.decimals);
  }

  if (supplyValue == null || supplyDecimals === null) {
    return {
      mint,
      ownerProgram,
      decimals: null,
      supplyRaw,
      supplyUi,
      accountSlot,
      supplySlot,
      rpcUrlLabel: label,
      status: "UNIT_UNVERIFIED",
      reason: "getTokenSupply did not expose decimals",
    };
  }
  if (mintDecimals === null) {
    return {
      mint,
      ownerProgram,
      decimals: null,
      supplyRaw,
      supplyUi,
      accountSlot,
      supplySlot,
      rpcUrlLabel: label,
      status: "UNIT_UNVERIFIED",
      reason: "mint account data does not expose decimals",
    };
  }
  if (mintDecimals !== supplyDecimals) {
    return {
      mint,
      ownerProgram,
      decimals: null,
      supplyRaw,
      supplyUi,
      accountSlot,
      supplySlot,
      rpcUrlLabel: label,
      status: "UNIT_UNVERIFIED",
      reason: `decimals disagreement: mint account ${mintDecimals} vs getTokenSupply ${supplyDecimals}`,
    };
  }

  return {
    mint,
    ownerProgram,
    decimals: supplyDecimals,
    supplyRaw,
    supplyUi,
    accountSlot,
    supplySlot,
    rpcUrlLabel: label,
    status: "OK",
  };
}
