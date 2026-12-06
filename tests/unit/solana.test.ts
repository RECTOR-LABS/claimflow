import { afterEach, describe, expect, it, vi, type Mock } from "vitest";
import {
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  assertRpcHostAllowed,
  parseScaledUiAmount,
  verifyMint,
} from "@/lib/solana";

// Solana read-only verification contract (SPEC-BE §6, ADR-005):
// getAccountInfo + getTokenSupply with both RPC slots recorded; null
// account or a non-token owner program ⇒ MINT_VERIFICATION_FAILED;
// decimals disagreement or absence ⇒ UNIT_UNVERIFIED; only https RPC
// hosts are ever contacted. All RPC responses are hand-built JSON-RPC
// envelopes over an injected fetch — no live service is called.

const MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const RPC_URL = "https://rpc.example.invalid";

type RpcCall = { method: string; params: unknown[] };
type JsonRpcResult = Record<string, unknown>;
type RpcFetchImpl = (
  url: string | URL,
  init?: RequestInit,
) => Promise<Response>;
type RpcMock = {
  fetch: typeof fetch;
  impl: Mock<RpcFetchImpl>;
  calls: RpcCall[];
};

function rpcFetch(handlers: Record<string, JsonRpcResult | null>): RpcMock {
  const calls: RpcCall[] = [];
  const impl = vi.fn(async (url: string | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, unknown> | null;
    if (body === null) throw new Error("expected a JSON-RPC request body");
    const method = String(body.method);
    calls.push({
      method,
      params: Array.isArray(body.params) ? body.params : [],
    });
    const result = handlers[method];
    const text = JSON.stringify({ jsonrpc: "2.0", id: body.id, result });
    return {
      ok: true,
      status: 200,
      text: async () => text,
      json: async () => JSON.parse(text),
    } as unknown as Response;
  });
  return { fetch: impl as unknown as typeof fetch, impl, calls };
}

/** Default jsonParsed mint info: decimals plus the scaled UI extension. */
function mintInfo(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    decimals: 6,
    mintAuthority: "Auth1111111111111111111111111111111111111",
    extensions: [
      {
        extension: "scaledUiAmountConfig",
        state: {
          multiplier: "1",
          newMultiplier: "2",
          newMultiplierEffectiveTimestamp: 1736000000,
        },
      },
    ],
    ...overrides,
  };
}

/** A jsonParsed mint account owned by Token-2022. */
function mintAccountResult(
  slot = 123456789,
  owner = TOKEN_2022_PROGRAM_ID,
  info: Record<string, unknown> = mintInfo(),
): JsonRpcResult {
  return {
    context: { slot },
    value: {
      executable: false,
      owner,
      lamports: 1_000_000,
      rentEpoch: 18446744073709552000,
      space: 350,
      data: {
        program: "spl-token-2022",
        space: 350,
        parsed: { type: "mint", info },
      },
    },
  };
}

function tokenSupplyResult(
  slot = 123456790,
  decimals: number | null = 6,
): JsonRpcResult {
  return {
    context: { slot },
    value: {
      amount: "999999999999",
      decimals,
      uiAmount: 999999.999999,
      uiAmountString: "999999.999999",
    },
  };
}

/** The jsonParsed account-data object verifyMint hands to the parser. */
function parsedMintData(info: Record<string, unknown>): Record<string, unknown> {
  return {
    program: "spl-token-2022",
    space: 350,
    parsed: { type: "mint", info },
  };
}

async function verifyWith(handlers: Record<string, JsonRpcResult | null>) {
  const mock = rpcFetch(handlers);
  const check = await verifyMint(MINT, RPC_URL, { fetchImpl: mock.fetch });
  return { check, calls: mock.calls };
}

afterEach(() => {
  delete process.env.RPC_URL_LABEL;
});

describe("verifyMint", () => {
  it("null account is MINT_VERIFICATION_FAILED with slot", async () => {
    const { check, calls } = await verifyWith({
      getAccountInfo: { context: { slot: 123456789 }, value: null },
    });

    expect(check.status).toBe("MINT_VERIFICATION_FAILED");
    expect(check.accountSlot).toBe(123456789);
    expect(check.supplySlot).toBeNull();
    expect(check.ownerProgram).toBeNull();
    expect(check.decimals).toBeNull();
    expect(check.reason).toBeTruthy();
    // Nothing else is worth asking once the mint account is absent.
    expect(calls.map((c) => c.method)).toEqual(["getAccountInfo"]);
  });

  it("wrong owner program is MINT_VERIFICATION_FAILED with reason", async () => {
    const { check, calls } = await verifyWith({
      getAccountInfo: mintAccountResult(
        123456789,
        "11111111111111111111111111111111",
      ),
    });

    expect(check.status).toBe("MINT_VERIFICATION_FAILED");
    expect(check.ownerProgram).toBe("11111111111111111111111111111111");
    expect(check.accountSlot).toBe(123456789);
    expect(check.reason).toMatch(/owner/i);
    expect(calls.map((c) => c.method)).toEqual(["getAccountInfo"]);
  });

  it("decimals disagreement is UNIT_UNVERIFIED", async () => {
    const { check } = await verifyWith({
      getAccountInfo: mintAccountResult(), // mint info decimals: 6
      getTokenSupply: tokenSupplyResult(123456790, 8),
    });

    expect(check.status).toBe("UNIT_UNVERIFIED");
    expect(check.decimals).toBeNull(); // fail-closed: unit unverified
    expect(check.reason).toMatch(/decimals/i);
    // The raw evidence is still recorded, but never as a verified unit.
    expect(check.supplyRaw).toBe("999999999999");
    expect(check.supplyUi).toBe("999999.999999");
    expect(check.accountSlot).toBe(123456789);
    expect(check.supplySlot).toBe(123456790);
  });

  it("missing supply decimals is UNIT_UNVERIFIED", async () => {
    const { check } = await verifyWith({
      getAccountInfo: mintAccountResult(),
      getTokenSupply: tokenSupplyResult(123456790, null),
    });

    expect(check.status).toBe("UNIT_UNVERIFIED");
    expect(check.decimals).toBeNull();
    expect(check.reason).toBeTruthy();
  });

  it("both rpc slots are recorded on a passing check", async () => {
    process.env.RPC_URL_LABEL = "helius-main";
    const mock = rpcFetch({
      getAccountInfo: mintAccountResult(123456789),
      getTokenSupply: tokenSupplyResult(123456790),
    });
    const check = await verifyMint(MINT, RPC_URL, { fetchImpl: mock.fetch });

    expect(check.status).toBe("OK");
    expect(check.reason).toBeUndefined();
    expect(check.ownerProgram).toBe(TOKEN_2022_PROGRAM_ID);
    expect(check.decimals).toBe(6);
    expect(check.supplyRaw).toBe("999999999999");
    expect(check.supplyUi).toBe("999999.999999");
    expect(check.accountSlot).toBe(123456789);
    expect(check.supplySlot).toBe(123456790);
    expect(check.rpcUrlLabel).toBe("helius-main");
    // Read-only and allowlisted by construction: only the two documented
    // reads, only against the one configured host.
    expect(mock.calls.map((c) => c.method)).toEqual([
      "getAccountInfo",
      "getTokenSupply",
    ]);
    for (const call of mock.calls) {
      expect(String(call.params[0])).toBe(MINT);
    }
    for (const args of mock.impl.mock.calls) {
      expect(String(args[0])).toBe(RPC_URL);
    }
  });

  it("rpc provider label falls back to the host string", async () => {
    const { check } = await verifyWith({
      getAccountInfo: mintAccountResult(),
      getTokenSupply: tokenSupplyResult(),
    });

    expect(check.rpcUrlLabel).toBe("rpc.example.invalid");
  });

  it("mint account without exposed decimals is UNIT_UNVERIFIED", async () => {
    const { check } = await verifyWith({
      getAccountInfo: mintAccountResult(
        123456789,
        TOKEN_2022_PROGRAM_ID,
        mintInfo({ decimals: undefined, type: "unknown" }),
      ),
      getTokenSupply: tokenSupplyResult(),
    });

    expect(check.status).toBe("UNIT_UNVERIFIED");
    expect(check.reason).toMatch(/decimals/i);
  });

  it("non-https rpc url is rejected", async () => {
    expect(() => assertRpcHostAllowed("http://rpc.example.invalid")).toThrow(
      /https/i,
    );
    const mock = rpcFetch({ getAccountInfo: mintAccountResult() });
    await expect(
      verifyMint(MINT, "http://rpc.example.invalid", { fetchImpl: mock.fetch }),
    ).rejects.toThrow(/https/i);
    expect(mock.calls).toHaveLength(0);
  });
});

describe("assertRpcHostAllowed", () => {
  it("accepts https and derives label from RPC_URL_LABEL or the host", () => {
    process.env.RPC_URL_LABEL = "helius-main";
    expect(assertRpcHostAllowed(RPC_URL)).toEqual({
      host: "rpc.example.invalid",
      label: "helius-main",
    });
    delete process.env.RPC_URL_LABEL;
    expect(assertRpcHostAllowed(RPC_URL)).toEqual({
      host: "rpc.example.invalid",
      label: "rpc.example.invalid",
    });
  });

  it("rejects unparseable and non-https urls", () => {
    expect(() => assertRpcHostAllowed("not a url")).toThrow();
    expect(() => assertRpcHostAllowed("http://rpc.example.invalid")).toThrow(
      /https/i,
    );
  });
});

describe("parseScaledUiAmount", () => {
  it("scaled UI amount extension is parsed never invented", () => {
    const withExtension = parsedMintData(
      mintInfo({
        extensions: [
          {
            extension: "scaledUiAmountConfig",
            state: {
              multiplier: "1",
              newMultiplier: "2",
              newMultiplierEffectiveTimestamp: 1736000000,
            },
          },
        ],
      }),
    );
    const parsed = parseScaledUiAmount(withExtension);
    expect(parsed).toEqual({
      multiplier: 1,
      newMultiplier: 2,
      newMultiplierEffectiveTimestamp: "1736000000",
    });

    // The RPC upcasts integers to bigint; the timestamp stays a string.
    const bigintState = {
      multiplier: "1",
      newMultiplier: "2",
      // The RPC upcasts JSON integers to bigint (ES2017 target: no literal).
      newMultiplierEffectiveTimestamp: BigInt(1736000000),
    };
    expect(
      parseScaledUiAmount(
        parsedMintData(
          mintInfo({ extensions: [{ extension: "scaledUiAmountConfig", state: bigintState }] }),
        ),
      ),
    ).toEqual(parsed);

    // Only exposed fields are returned; absent pending fields stay absent.
    expect(
      parseScaledUiAmount(
        parsedMintData(
          mintInfo({
            extensions: [
              { extension: "scaledUiAmountConfig", state: { multiplier: "1" } },
            ],
          }),
        ),
      ),
    ).toStrictEqual({ multiplier: 1 });

    // No extension, no state, or no account data at all ⇒ null.
    expect(parseScaledUiAmount(parsedMintData(mintInfo({ extensions: [] })))).toBeNull();
    expect(
      parseScaledUiAmount(
        parsedMintData(
          mintInfo({ extensions: [{ extension: "scaledUiAmountConfig", state: null }] }),
        ),
      ),
    ).toBeNull();
    expect(parseScaledUiAmount(undefined)).toBeNull();
    expect(parseScaledUiAmount({ program: "spl-token", space: 165 })).toBeNull();
  });

  it("token program constants stay distinct", () => {
    expect(TOKEN_PROGRAM_ID).toBe("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
    expect(TOKEN_2022_PROGRAM_ID).toBe(
      "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
    );
  });
});
