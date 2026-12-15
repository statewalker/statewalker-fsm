// The identity check of the conformance suite has teeth: a process whose handler is not
// idempotent (it appends to a file it read) does not continue identically after a reload.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { expect, it } from "vitest";
import { checkIdentical } from "../../src/conformance/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const host = { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) };

it("a run whose handler appends to a file diverges once reloaded", async () => {
  const { checked, mismatches } = await checkIdentical(host, "counter", 4);
  expect(checked).toBe(4);
  expect(mismatches.length).toBeGreaterThan(0);
}, 60_000);

it("an idempotent run does not", async () => {
  const { mismatches } = await checkIdentical(host, "loop", 6);
  expect(mismatches).toEqual([]);
}, 60_000);
