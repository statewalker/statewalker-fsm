// An engine paced in slices (statewalker-fsm#226): its runs commit at most a slice's commits, then
// wait for the host to begin the next slice; a run goes on across slices and ends as it would
// unpaced. A Durable Object begins a slice at each of its events.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { user } from "../../src/conformance/index.ts";
import { shapeLibrary } from "../../src/conformance/scale-harness.ts";
import {
  createEngine,
  filesRunStore,
  importLoader,
  manualClock,
  singleUserPolicy,
} from "../../src/core/index.ts";
import { Pacer } from "../../src/core/pacer.ts";
import { buildLibrary } from "../../src/definitions/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const ROUNDS = 12;
const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

describe("an engine paced in slices", () => {
  it("stops a run once a slice is spent, and ends it over the next slices", async () => {
    const built = await buildLibrary(shapeLibrary(0), { bundler: nodeBundler() });
    expect(built.valid).toBe(true);
    const bundles = new Map(built.bundles.map((b) => [b.manifest.hash, b]));
    let spent = 0;
    const pacer = new Pacer({ commits: 3, ms: 60_000 }, { onSpent: () => spent++ });
    const engine = createEngine({
      runStore: filesRunStore(new MemFilesApi()),
      clock: manualClock(0),
      loader: importLoader(async (hash) => bundles.get(hash)),
      policy: singleUserPolicy(user),
      pacer,
    });
    let steps = 0;
    engine.bus.on("step", () => {
      steps++;
    });
    const process = built.bundles.find((b) => b.manifest.name === "L0")?.manifest.hash as string;
    const parameters = { index: 0, width: 1, leaves: 0, waiting: 0, files: 0, fileBytes: 0 };
    const handle = await engine.start({
      process,
      actor: user,
      parameters: { ...parameters, rounds: ROUNDS },
      runId: "paced",
    });
    let ended = false;
    void handle.finished.then(() => {
      ended = true;
    });
    for (let i = 0; i < 20; i++) await tick();
    // The first slice is spent: the run waits for the next one.
    expect(spent).toBe(1);
    expect(ended).toBe(false);
    const inFirst = steps;
    for (let i = 0; i < 20; i++) await tick();
    expect(steps).toBe(inFirst);
    let slices = 1;
    while (!ended && slices < 100) {
      pacer.begin();
      slices++;
      for (let i = 0; i < 10 && !ended && !pacer.spent; i++) await tick();
    }
    const end = await handle.finished;
    expect(end.status).toBe("completed");
    expect(slices).toBeGreaterThan(3);
  });
});
