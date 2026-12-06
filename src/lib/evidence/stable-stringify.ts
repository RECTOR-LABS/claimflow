// Canonical JSON serialization (SPEC-BE §12): recursively sorted object
// keys, no whitespace. Arrays keep their order — key order is never
// load-bearing in a bundle, array order (bucket chronology) is. The
// canonical bundle hash (bundle.ts) hashes exactly this byte string, so
// two logically identical bundles serialize identically whatever key
// order they were built with.

/**
 * Serialize `value` as JSON with object keys sorted at every level and no
 * insignificant whitespace. Semantics match `JSON.stringify` (undefined
 * object keys are skipped, undefined array entries become null) except
 * that values with no JSON representation — bigint, function, symbol —
 * throw instead of silently degrading.
 */
export function stableStringify(value: unknown): string {
  const out: string[] = [];
  write(value, out);
  return out.join("");
}

function write(value: unknown, out: string[]): void {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    out.push(JSON.stringify(value));
    return;
  }
  if (Array.isArray(value)) {
    out.push("[");
    for (let i = 0; i < value.length; i += 1) {
      if (i > 0) out.push(",");
      write(value[i] === undefined ? null : value[i], out);
    }
    out.push("]");
    return;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    out.push("{");
    let first = true;
    for (const key of Object.keys(record).sort()) {
      const child = record[key];
      if (child === undefined) continue;
      if (!first) out.push(",");
      first = false;
      out.push(JSON.stringify(key), ":");
      write(child, out);
    }
    out.push("}");
    return;
  }
  throw new TypeError(`stableStringify: no JSON form for ${typeof value}`);
}
