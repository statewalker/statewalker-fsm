// History scenarios: run repositories, restore at any stamp, and resume of a stopped run.
import { runFolder } from "../core/index.ts";
import type { HistoryEntry } from "../history/index.ts";
import { linearLibrary, readEntries, setup, user } from "./engine-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const DRAFT = "# Draft\n\nfour words of text\n";

async function stampsOf(history: { entries(run: string, i: string): AsyncIterable<HistoryEntry> }) {
  const out: HistoryEntry[] = [];
  for await (const e of history.entries("r1", "root")) out.push(e);
  return out;
}

export const historyScenarios: Scenario[] = [
  {
    name: "history: a run restored at any stamp is the run as it was then",
    replay: true,
    async run(host) {
      const { engine, history, hashes, runStore } = await setup(host, linearLibrary());
      const run = await engine.start({
        process: hashes.get("Linear") as string,
        actor: user,
        runId: "r1",
      });
      await run.finished;
      check(
        await runStore.files.exists(`${runFolder("r1")}/.git/HEAD`),
        "the run folder is a git repository",
      );
      const entries = await stampsOf(history);
      const expected: Array<[string, string[], string | undefined, string]> = [
        ["start", [], undefined, "running"],
        ["step 0", ["Linear", "Draft"], undefined, "running"],
        ["outputs", ["Linear", "Draft"], undefined, "running"],
        ["write", ["Linear", "Draft"], DRAFT, "running"],
        ["step 1", ["Linear", "Review"], DRAFT, "running"],
        ["step 2", [], DRAFT, "running"],
        ["end", [], DRAFT, "completed"],
      ];
      check(entries.length === expected.length, `entries: ${json(entries)}`);
      for (const [i, entry] of entries.entries()) {
        const [label, path, draft, status] = expected[i];
        const state = await history.restore("r1", entry.stamp);
        const root = state.instances[0];
        const actual = [root.machine.path, await state.read("root", "draft.md"), root.status];
        check(
          json(actual) === json([path, draft, status]) && state.stamp === entry.stamp,
          `restored at ${label}: ${json(actual)}, expected ${json([path, draft, status])}`,
        );
      }
    },
  },
  {
    name: "history: a stopped run resumes from its repository and ends as an unstopped run does",
    replay: true,
    async run(host) {
      const first = await setup(host, linearLibrary());
      const run = await first.engine.start({
        process: first.hashes.get("Linear") as string,
        actor: user,
        runId: "r1",
      });
      run.control.hold();
      // Draft's proposal is held, then committed; Review's proposal stays held: the engine stops.
      for (let i = 0; i < 200 && run.control.held.length === 0; i++) {
        await new Promise((r) => setTimeout(r, 0));
      }
      check(await run.control.step(), "drafted is committed");
      for (let i = 0; i < 200 && run.control.held.length === 0; i++) {
        await new Promise((r) => setTimeout(r, 0));
      }
      check(run.control.held.length === 1, "reviewed is held");

      const second = first.another();
      const resumed = await second.history.resume("r1");
      const end = await resumed.finished;
      check(end.status === "completed", `the resumed run completes: ${json(end)}`);
      const steps = (await readEntries(second.history, "r1"))
        .filter((e) => e.type === "step")
        .map((e) => [e.step, e.event, e.to]);
      check(
        json(steps) ===
          json([
            [0, "", ["Linear", "Draft"]],
            [1, "drafted", ["Linear", "Review"]],
            [2, "reviewed", []],
          ]),
        `the history goes on where it stopped: ${json(steps)}`,
      );
      const index = await second.history.runs({ status: "completed" });
      check(index.length === 1 && index[0].run === "r1", `the run index: ${json(index)}`);
    },
  },
  {
    // statewalker/statewalker-fsm#99: the resumed visit's handler writes the same draft again.
    name: "history: a visit resumed after its handler wrote its outputs passes the outputs check",
    replay: true,
    async run(host) {
      const first = await setup(host, linearLibrary());
      const run = await first.engine.start({
        process: first.hashes.get("Linear") as string,
        actor: user,
        runId: "r1",
      });
      run.control.hold();
      // Draft's handler wrote draft.md and its trigger proposed `drafted`, held: the engine stops.
      for (let i = 0; i < 200 && run.control.held.length === 0; i++) {
        await new Promise((r) => setTimeout(r, 0));
      }
      check(run.control.held.length === 1, "drafted is held");

      const second = first.another();
      const resumed = await second.history.resume("r1");
      const end = await resumed.finished;
      check(end.status === "completed", `the resumed run completes: ${json(end)}`);
      const steps = (await readEntries(second.history, "r1"))
        .filter((e) => e.type === "step")
        .map((e) => e.event);
      check(json(steps) === json(["", "drafted", "reviewed"]), `the steps: ${json(steps)}`);
    },
  },
];
