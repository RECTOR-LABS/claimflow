import { headers } from "next/headers";
import type { z } from "zod";

/**
 * Server-side fetch to the internal read API (plan Task 19, SPEC-FE §3).
 * Builds an absolute URL from the request host, validates the response
 * against the route's zod contract, and throws `ApiContractError` when the
 * wire format or the status line deviates — the FE never renders unvalidated
 * data.
 */
export class ApiContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiContractError";
  }
}

export async function apiFetch<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const headerList = await headers();
  const host = headerList.get("host");
  if (host === null) {
    throw new ApiContractError(`GET ${path}: no request host available`);
  }
  const forwardedProto = headerList.get("x-forwarded-proto");
  const proto =
    forwardedProto?.split(",")[0]?.trim() ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");

  const res = await fetch(`${proto}://${host}${path}`, { cache: "no-store" });
  if (!res.ok) {
    throw new ApiContractError(`GET ${path} failed with status ${res.status}`);
  }

  const body: unknown = await res.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiContractError(
      `GET ${path} response failed contract validation: ${parsed.error.message}`,
    );
  }
  return parsed.data;
}
