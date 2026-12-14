// Continuation scenarios (statewalker-root#664): a root ending with an event its chart lists in
// `continue` starts a new linked run on the same pinned closure, from its final variables, root
// data and shared data; `continuedFrom`/`continuedAs` link the runs both ways.

import { runFolder } from "../core/index.ts";
import { buildLibrary } from "../definitions/index.ts";
import { removeIndexEntry } from "../history/index.ts";
import { setup, user } from "./engine-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const decoder = new TextDecoder();

/**
 * `Counter` counts `rounds` visits of `Count` per run, writing `count.txt` (its root data) and the
 * shared `total.txt`, then ends with `more` (which continues) until its `generation` reaches
 * `generations`, and then with `done`.
 */
export function counterLibrary(options: { generations: number; rounds: number }) {
  return {
    "Counter/process.json": file({
      name: "Counter",
      version: 1,
      description: "Count in generations.",
      parameters: {
        type: "object",
        properties: { generation: { type: "integer" }, total: { type: "integer" } },
      },
    }),
    "Counter/process.fsm.json": file({
      key: "Counter",
      description: "Count, then continue as a new run.",
      outcome: "Counted every generation.",
      continue: ["more"],
      transitions: [
        ["", "*", "Count"],
        ["Count", "again", "Count"],
        ["Count", "more", ""],
        ["Count", "done", ""],
      ],
      states: [
        {
          key: "Count",
          description: "Count one.",
          outcome: "Counted.",
          outputs: { files: [{ path: "count.txt", description: "The count." }] },
          events: { again: "Again.", more: "Continue.", done: "The last generation." },
        },
      ],
    }),
    "Counter/handlers/main/count.ts": [
      `export async function Count(ctx: any) {`,
      `  const total = (ctx.variables.total ?? 0) + ctx.visit;`,
      `  await ctx.files.write("count.txt", String(ctx.visit));`,
      `  const shared = await ctx.shared.read("total.txt");`,
      `  if (shared?.content !== String(total)) {`,
      `    await ctx.shared.write("total.txt", String(total), { version: shared?.version });`,
      `  }`,
      `}`,
      ``,
    ].join("\n"),
    "Counter/triggers/count.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Count = observe({ watch: ["file:/count.txt", "var:generation", "var:total"] }, (d) => {`,
      `  const visit = d.get("state:visit") as number;`,
      `  if (d.get("file:/count.txt") !== String(visit)) return undefined;`,
      `  if (visit < ${options.rounds}) return "again";`,
      `  const generation = (d.get("var:generation") as number | undefined) ?? 1;`,
      `  const total = ((d.get("var:total") as number | undefined) ?? 0) + visit;`,
      `  return generation < ${options.generations}`,
      `    ? { event: "more", assign: { generation: generation + 1, total } }`,
      `    : { event: "done", assign: { total } };`,
      `});`,
      ``,
    ].join("\n"),
  };
}

async function readText(files: { read(path: string): AsyncIterable<Uint8Array> }, path: string) {
  let text = "";
  for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

export const continuationScenarios: Scenario[] = [
  {
    name: "continuation: a root ending with a `continue` event starts a linked run on the same closure",
    replay: true,
    async run(host) {
      const s = await setup(host, counterLibrary({ generations: 3, rounds: 2 }));
      const hash = s.hashes.get("Counter") as string;
      const first = await s.engine.start({ process: hash, actor: user, runId: "c" });
      check((await first.finished).event === "more", "the first run ends continuing");
      await s.history.settled("c");
      const ids = ["c", "c.2", "c.3"];
      for (const id of ids.slice(1)) {
        const handle = s.engine.handle(id);
        if (handle) await handle.finished;
        await s.history.settled(id);
      }
      const records = await Promise.all(ids.map((id) => s.history.record(id)));
      check(
        records.every((r) => r?.hash === hash && json(r.pinned) === json([hash])),
        `every generation runs the same pinned closure: ${json(records)}`,
      );
      check(
        records[0]?.continuedAs === "c.2" &&
          records[1]?.continuedFrom === "c" &&
          records[1]?.continuedAs === "c.3" &&
          records[2]?.continuedFrom === "c.2" &&
          records[2]?.continuedAs === undefined,
        `the runs link both ways: ${json(records)}`,
      );
      check(
        records.every((r) => r?.status === "completed" && json(r.owner) === json(user)),
        "each generation completed, owned by the starter",
      );
      const last = await s.history.restore("c.3");
      const root = last.instances.find((i) => i.instance === "root");
      check(
        root?.variables.generation === 3 && root.variables.total === 6,
        `the last generation starts from the previous one's variables: ${json(root?.variables)}`,
      );
      // The previous generation's root data and shared data were carried over at the start.
      const started = await s.history.restore(
        "c.2",
        (await s.history.page("c.2")).entries[0].stamp,
      );
      check(
        (await started.read("root", "count.txt")) === "2" &&
          (await started.readShared("total.txt")) === "2",
        "a continuation starts with its predecessor's root data and shared data",
      );
      const index = await s.history.runs();
      check(
        json(index.map((e) => [e.run, e.continuedFrom ?? null, e.continuedAs ?? null])) ===
          json([
            ["c", null, "c.2"],
            ["c.2", "c", "c.3"],
            ["c.3", "c.2", null],
          ]),
        `the run index lists the links: ${json(index)}`,
      );
      check(
        (await readText(s.runStore.files, `${runFolder("c.3")}/shared/total.txt`)) === "6",
        "the shared data goes on counting",
      );
    },
  },
  {
    name: "continuation: a continuation not started (a crash after the end commit) starts once",
    replay: true,
    async run(host) {
      const s = await setup(host, counterLibrary({ generations: 2, rounds: 2 }));
      const hash = s.hashes.get("Counter") as string;
      await (await s.engine.start({ process: hash, actor: user, runId: "k" })).finished;
      await s.history.settled("k");
      await s.engine.handle("k.2")?.finished;
      await s.history.settled("k.2");
      check(
        (await s.history.continuation("k")) === undefined,
        "a continuation already started is not started again",
      );
      // As if the engine stopped between the end commit of `k` and the start of `k.2`.
      await s.runStore.files.remove(runFolder("k.2"));
      await removeIndexEntry(s.runStore.files, "k.2");
      const other = s.another();
      const handle = await other.history.continuation("k");
      check(handle?.id === "k.2", `the pending continuation starts: ${handle?.id}`);
      await handle?.finished;
      await other.history.settled("k.2");
      check((await other.history.continuation("k")) === undefined, "and only once");
      const record = await other.history.record("k.2");
      check(
        record?.continuedFrom === "k" && record.status === "completed",
        `the restarted continuation links back: ${json(record)}`,
      );
    },
  },
  {
    name: "continuation: the build checks `continue` names root end events, on the root only",
    // A build only: no run, nothing for the replay-everything mode to check.
    replay: false,
    async run({ bundler }) {
      const files = counterLibrary({ generations: 2, rounds: 1 });
      const chart = JSON.parse(files["Counter/process.fsm.json"]);
      chart.continue = ["again"];
      chart.states[0].continue = ["more"];
      const built = await buildLibrary(
        { ...files, "Counter/process.fsm.json": file(chart) },
        { bundler },
      );
      const issues = built.issues.filter((i) => i.rule === "C1").map((i) => i.message);
      check(
        !built.valid &&
          issues.some((m) => m.includes('"again"')) &&
          issues.some((m) => m.includes("root only")),
        `C1 reports both: ${json(built.issues)}`,
      );
    },
  },
];
