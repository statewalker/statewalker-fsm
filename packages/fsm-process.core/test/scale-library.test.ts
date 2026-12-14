// The scale scenario's library (src/conformance/scale-scenarios.ts, statewalker-fsm#259): its
// root loops, then continues once as a new run, which must complete whatever the rounds.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { scaleLibrary, setup, user } from "../src/conformance/index.ts";
import { filesRunStore } from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";

async function continuation(rounds: number) {
  const s = await setup(
    { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
    scaleLibrary({ children: 2, waiting: 0, entries: 0 }),
  );
  const run = await s.engine.start({
    process: s.hashes.get("Scale") as string,
    actor: user,
    parameters: { rounds },
    runId: "scale",
  });
  expect(await run.finished).toMatchObject({ status: "completed", event: "more" });
  await s.history.settled("scale");
  const continuedAs = (await s.history.record("scale"))?.continuedAs as string;
  await s.engine.handle(continuedAs)?.finished;
  await s.history.settled(continuedAs);
  return (await s.history.restore(continuedAs)).instances[0];
}

describe("the scale scenario's library", () => {
  for (const rounds of [1, 2]) {
    it(`continues once as a run that completes, after ${rounds} loop visit(s)`, async () => {
      const root = await continuation(rounds);
      expect(root.reasons ?? {}).toEqual({});
      expect(root.status).toBe("completed");
      expect(root.machine?.event).toBe("done");
    });
  }
});
