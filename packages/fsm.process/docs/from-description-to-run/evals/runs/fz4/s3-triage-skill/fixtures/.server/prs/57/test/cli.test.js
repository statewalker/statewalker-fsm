import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../src/cli.js", import.meta.url));

test("next --json prints an object", () => {
  const out = execFileSync(process.execPath, [cli, "next", "basil", "--last", "2026-04-01", "--json"], { encoding: "utf8" });
  assert.deepEqual(JSON.parse(out), { plant: "basil", next: "2026-04-04" });
});
