import { expect, it } from "vitest";
import Home from "@/app/page";

// The Interfaces block promises the "@/*" import alias. tsc's tsconfig paths
// do not apply to the test runner; vitest.config.ts must resolve it via
// resolve.alias. This import fails with "Failed to resolve import" if the
// alias is dropped.
it("resolves @/ imports to src/", () => {
  expect(typeof Home).toBe("function");
});
