// PROTOTYPE (statewalker-root#687, aspect 4): with checkpoints outside git (mode iii), what was
// written since the last commit lives only in the run folder. A run reloaded from its checkpoint
// must still commit it at its next run commit: the paths to commit are not memory.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import {
  createEngine,
  filesRunStore,
  importLoader,
  manualClock,
  runFolder,
  singleUserPolicy,
} from "../../src/core/index.ts";
import { buildLibrary, type ProcessBundle } from "../../src/definitions/index.ts";
import { createHistory } from "../../src/history/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { loopLibrary } from "./bench.ts";

const user = { kind: "person" as const, id: "me" };
const tick = () => new Promise((r) => setTimeout(r, 0));
async function until(cond: () => boolean) {
  for (let i = 0; i < 2000 && !cond(); i++) await tick();
  if (!cond()) throw new Error("timed out");
}

it("a reloaded run commits what was checkpointed but not committed before the reload", async () => {
  const built = await buildLibrary(loopLibrary(), { bundler: nodeBundler() });
  const byHash = new Map<string, ProcessBundle>(built.bundles.map((b) => [b.manifest.hash, b]));
  const runStore = filesRunStore(new MemFilesApi());
  const clock = manualClock(Date.UTC(2026, 0, 1));
  const make = () => {
    const history = createHistory(runStore, {
      vcs: webrunVcs(),
      checkpoint: "snapshot",
      logTimeout: 1000,
    });
    const engine = createEngine({
      runStore,
      clock,
      loader: importLoader(async (h) => byHash.get(h)),
      policy: singleUserPolicy(user),
      extensions: [history.extension],
    });
    return { engine, history };
  };
  const first = make();
  const handle = await first.engine.start({
    process: built.bundles[0].manifest.hash,
    actor: user,
    runId: "r1",
    parameters: { limit: 25 },
  });
  handle.control.hold();
  for (let i = 1; i < 15; i++) {
    await until(() => handle.control.held.length === 1);
    await handle.control.step();
  }
  await until(() => handle.control.held.length === 1);
  // Dropped at leaf entry 15: out.txt ("visit 10") is checkpointed, never committed.
  const second = make();
  const commits: string[] = [];
  second.engine.bus.on("run.committed", ({ commit }) => {
    commits.push(commit);
  });
  // Time passes after the reload: the second step after it makes a run commit.
  let advanced = false;
  second.engine.bus.on("step", () => {
    if (!advanced) clock.advance(2000);
    advanced = true;
  });
  await second.history.resume("r1");
  await until(() => commits.length > 0);
  const repo = await webrunVcs().open(runStore.files, runFolder("r1"));
  const read = async (path: string) => {
    const bytes = await repo.read(commits[0], path);
    return bytes && new TextDecoder().decode(bytes);
  };
  expect(await read("instances/root/data/out.txt")).toBe("visit 10");
  const chunks = await repo.list(commits[0], "instances/root/log");
  let lines = 0;
  for (const c of chunks)
    lines += ((await read(`instances/root/log/${c}`)) ?? "").split("\n").length - 1;
  expect(lines).toBeGreaterThan(15);
});
