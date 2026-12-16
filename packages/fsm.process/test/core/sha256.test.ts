import { describe, expect, it } from "vitest";
import { Sha256 } from "../../src/core/sha256.ts";

const hex = (b: ArrayBuffer) =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

describe("incremental SHA-256", () => {
  it.each([0, 1, 55, 56, 63, 64, 65, 1000, 70_000])(
    "matches WebCrypto for %i bytes in pieces",
    async (n) => {
      const bytes = new Uint8Array(n).map((_, i) => (i * 31 + 7) & 0xff);
      const h = new Sha256();
      for (let i = 0; i < n; i += 13) h.update(bytes.subarray(i, i + 13));
      expect(h.hex()).toBe(hex(await crypto.subtle.digest("SHA-256", bytes)));
    },
  );
});
