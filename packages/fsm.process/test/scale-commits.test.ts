// A wide run's commits (statewalker/statewalker-fsm#289): a run commit takes every instance that
// logged since the last one. With a commit every `commitEntries` entries, a run of many
// interleaved children committed each child once per commit while it ran: the commits grew with
// the children and each took most of them, so the store calls bent upwards until each child was
// committed about once per entry. A commit waits until the entries since the last one are several
// per instance it takes. At CI size, with a small `commitEntries` standing for the default 10,000.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runShape, sweepWork } from "../src/conformance/index.ts";
import { nodeBundler, nodeRunStore } from "../src/node/index.ts";
import { SCENARIO_TIMEOUT } from "./scenario-timeouts.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

/** The work of a run of `width` children, with a run commit due every `commitEntries` entries. */
async function wide(width: number, commitEntries: number) {
  const dir = await mkdtemp(join(tmpdir(), "fsm-commits-"));
  dirs.push(dir);
  const m = await runShape(
    { bundler: nodeBundler(), runStore: () => nodeRunStore(dir) },
    { width, depth: 1 },
    { commitEntries },
  );
  return m.work;
}

describe("a wide run's commits", () => {
  it(
    "do not take each child again and again: the store calls and bytes read stay those of a run without them",
    async () => {
      // 32 children, 157 entries: a commit due every 8 entries took each child about 3 times.
      const committed = await wide(32, 8);
      const once = await wide(32, 1_000_000);
      for (const name of ["store calls", "bytes read"]) {
        const cost = sweepWork[name];
        const ratio = cost(committed) / cost(once);
        expect(ratio, `${name}: ${cost(committed)} against ${cost(once)}`).toBeLessThan(1.2);
      }
    },
    SCENARIO_TIMEOUT,
  );
});
