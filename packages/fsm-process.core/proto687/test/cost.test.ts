// Cost: trigger evaluations (and store reads) per step of a sample run, with and without
// dependency tracking. The run: a parent leaf waiting on its three children, a form, its inbox and
// a 1 h timeout; three child leaves waiting on their `done` variable and a 1 h timeout (10 armed
// triggers). Steps: 30 child progress writes, 10 unrelated variable writes, 5 shared writes, 3
// children ending (each a child event, then the engine's write of the child's end).
import { expect, it } from "vitest";
import { localEvaluator, type Strategy, TriggerEngine } from "../engine.ts";
import { memoryKv } from "../kv.ts";
import { triggers } from "../sample.ts";

async function sampleRun(mode: "T" | "D", strategy: Strategy) {
  const kv = memoryKv();
  const events: string[] = [];
  let steps = 0;
  const e: TriggerEngine = new TriggerEngine({
    kv,
    evaluator: localEvaluator(triggers),
    now: () => 0,
    strategy,
    onEvent: (ev) => {
      events.push(`${ev.id}:${ev.proposal.event}`);
      const m = /^1\.(\d):Work/.exec(ev.id);
      if (m) {
        steps++;
        void e.write([{ key: `child:${m[1]}`, value: { status: "completed", event: "done" } }]);
      }
    },
  });
  await e.arm("1:Collect", 1, [`Children.${mode}`, `Approve.${mode}`, "Inbox", "after:1h"]);
  for (const n of [1, 2, 3]) await e.arm(`1.${n}:Work`, 1, [`Work${n}.${mode}`, "after:1h"]);
  const armEvaluations = e.stats.evaluations;
  const write = async (key: string, value: unknown) => {
    steps++;
    await e.write([{ key, value }]);
  };
  for (let i = 0; i < 30; i++) await write(`var:c${(i % 3) + 1}`, { progress: i / 30 });
  for (let i = 0; i < 10; i++) await write("var:log", i);
  for (let i = 0; i < 5; i++) await write(`shared:/notes${i}.md`, "x");
  for (const n of [1, 2, 3]) await write(`var:c${n}`, { progress: 1, done: true });
  await e.notify([]); // drain the child-end writes
  expect(events, `${mode} ${strategy}`).toContain("1:Collect#0:childrenDone");
  const evals = e.stats.evaluations - armEvaluations;
  return { mode, strategy, steps, evals, perStep: +(evals / steps).toFixed(2), reads: e.stats.reads };
}

it("evaluations per step", async () => {
  const rows = [];
  for (const mode of ["T", "D"] as const)
    for (const strategy of ["all", "deps"] as const) rows.push(await sampleRun(mode, strategy));
  console.table(rows);
  const deps = rows.filter((r) => r.strategy === "deps");
  const all = rows.filter((r) => r.strategy === "all");
  for (const r of deps) expect(r.evals).toBeLessThan(all[0].evals / 4);
  // Tracked and declared re-evaluate the same triggers.
  expect(deps[0].evals).toBe(deps[1].evals);
});
