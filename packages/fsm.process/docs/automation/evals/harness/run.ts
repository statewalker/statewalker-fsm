// run.mjs <machine|agent|script> <workflow> <case> <out> <made>: one case played by one side, on simulated time.
// Writes seen.json (every effect and question, with its time), row.json (the facts that held, cost, time).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { STANDARD } from "../../engine/standard.ts";
import { CASES, type Json, PEOPLE, START } from "../cases.ts";
import { agent } from "./agent.ts";
import { machine } from "./machine.ts";
import { script } from "./script.ts";
import { type Costs, iso, type Reply, until, type Work } from "./side.ts";
import { createWorld } from "./world.ts";

export async function main([side, workflow, id, outDir, made = ""]: string[]) {
  delete process.env.GH_TOKEN;
  delete process.env.GITHUB_TOKEN;
  const out = resolve(outDir);
  mkdirSync(out, { recursive: true });
  const c = CASES[workflow]?.find((x) => x.id === id);
  if (!c) throw new Error(`no case ${workflow}/${id}`);
  const start = Date.parse(START[workflow]);
  const world = createWorld(c, start);
  const at = join(process.env.EVALS_DIR!, "workflows", workflow);
  const operations = JSON.stringify([
    ...JSON.parse(readFileSync(join(at, "operations.json"), "utf8")),
    STANDARD,
  ]);
  const costs: Costs = { usd: 0, calls: 0, input: 0, output: 0 };
  let spoilt = false;
  const spoil = (answer: Json) => {
    if (!c.misread || spoilt) return answer;
    const text = JSON.stringify(answer);
    if (!text.includes(c.misread[0])) return answer;
    spoilt = true;
    return JSON.parse(text.replace(c.misread[0], c.misread[1]));
  };
  const t0 = Date.now();
  // a case of a change begins on the version before it (BEFORE), and gets the given one on the way
  const begun = c.changed ? resolve(process.env.BEFORE ?? "") : made && resolve(made);
  let change = c.changed === undefined ? Infinity : start + c.changed;
  const works: Work[] = [];
  const events = c.events.map((e) => ({ at: start + (e.after ?? 0), data: e.data }));
  let current: Work | undefined;
  let stopped: (() => void) | undefined;
  let halt = new Promise<void>((r) => {
    stopped = r;
  });
  let stops = 0;
  // a stop may come while the side is still being started
  let restarted = 0;
  world.onStop(() => {
    stops++;
    stopped?.();
  });
  const due: { at: number; r: Reply }[] = [];
  const answered: Record<string, number> = {};
  let looked = 0;
  /** Somebody asked for the first time answers after their time; asked again later, at once. */
  const listen = () => {
    const { asks } = world.seen([]);
    for (; looked < asks.length; looked++) {
      const { to, at: when } = asks[looked];
      const p = c.people?.[to];
      if (!p || due.some((d) => d.r.who === to)) continue;
      const again = to in answered;
      if (again && ++answered[to] > 5) continue;
      if (!again) answered[to] = 0;
      due.push({ at: when + (again ? 60_000 : p.after), r: { who: to, yes: p.yes, says: p.says } });
    }
  };
  let problem = "";
  try {
    for (let i = 0; i < 400; i++) {
      for (const e of events
        .splice(0)
        .filter((x) => (x.at <= world.now ? true : (events.push(x), false))))
        works.push(
          await { machine, agent, script }[side as "machine"]({
            workflow,
            world,
            operations,
            made: begun,
            source: readFileSync(join(at, "source.md"), "utf8"),
            dir: works.length ? join(out, `work-${works.length}`) : join(out, "work"),
            people: PEOPLE[workflow],
            costs,
            spoil,
            event: e.data,
            n: works.length,
          }),
        );
      for (const w of works) {
        if (w.end()) continue;
        current = w;
        await until(w.advance(), halt);
        if (stops > restarted) {
          restarted = stops;
          halt = new Promise<void>((r) => {
            stopped = r;
          });
          await current.restart();
          await w.advance();
        }
      }
      listen();
      const next = Math.min(
        ...works.filter((w) => !w.end()).map((w) => w.wake() ?? Infinity),
        ...due.map((d) => d.at),
        ...events.map((e) => e.at),
        change,
      );
      // UNTIL: the case is left as it stands after so many hours, to be looked at
      const last = Number(process.env.UNTIL ?? 960) * 3600_000;
      if (next === Infinity || next - start > last) break;
      world.now = next;
      if (world.now >= change) {
        change = Infinity;
        for (const w of works) if (!w.end()) await w.change(resolve(made));
      }
      for (const d of due.splice(0)) {
        if (d.at > world.now) due.push(d);
        else for (const w of works) if (!w.end()) await w.reply(d.r);
      }
    }
  } catch (e) {
    problem = (e as Error).message;
    console.error(e);
  }
  const ends = works.map((w) => w.end() ?? "never ended");
  for (const w of works) await w.close().catch(() => {});
  const seen = world.seen(ends);
  const facts = Object.fromEntries(Object.entries(c.facts).map(([k, f]) => [k, !!f(seen)]));
  const row = {
    side,
    workflow,
    case: id,
    right: Object.values(facts).every(Boolean),
    facts,
    ends,
    usd: Math.round(costs.usd * 1e4) / 1e4,
    aiCalls: costs.calls,
    outputTokens: costs.output,
    requests: world.requests,
    sec: Math.round((Date.now() - t0) / 100) / 10,
    simHours: Math.round((world.now - start) / 36e4) / 10,
    ...(problem ? { problem } : {}),
    ...(c.misread ? { spoilt } : {}),
  };
  const line = (x: { at: number }) => ({ ...x, at: iso(x.at) });
  writeFileSync(
    join(out, "seen.json"),
    JSON.stringify({ effects: seen.effects.map(line), asks: seen.asks.map(line), ends }, null, 1),
  );
  writeFileSync(join(out, "row.json"), `${JSON.stringify(row)}\n`);
  console.log(JSON.stringify(row));
  process.exit(0);
}
