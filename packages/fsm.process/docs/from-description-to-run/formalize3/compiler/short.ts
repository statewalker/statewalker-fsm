// short.ts <work> <copy> waits|deadlines: a test copy of a compiled library in which the timers a generated
// path takes pass at once, so a wait of three days is tested in seconds. The library itself keeps its timers.
//   waits      every pure wait (a leaf only its timer moves on); the paths where no form's deadline passes
//   deadlines  the forms' deadlines too; only the paths where one passes (logs/compile.json `short.expiry`)
//   <path>     the timers of that one path of `short.timed` (`Process/Step`), and that path alone
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Json, Model } from "./model.ts";

/** Long enough for a scripted answer to come first, short enough to wait for. */
export const SHORT = "1500ms";

/** A chart with its pure waits (or those of `only`) passing at once, and with `deadlines` its forms' deadlines too. */
export function shortened(chart: Json, deadlines: boolean, only?: string[]): Json {
  const out = structuredClone(chart);
  const walk = (s: Json) => {
    for (const c of s.states ?? []) walk(c);
    const timers = [...Object.values(s.after ?? {}), ...Object.values(s.at ?? {})];
    if (s.states?.length || !timers.length) return;
    // the compiler writes a timer nothing but the clock can send as a rule that never holds
    const pure = (s.events ?? []).some((r: Json) => r.when === "false" && timers.includes(r.event));
    if ((!pure && !deadlines) || (only && !only.includes(s.key))) return;
    s.after = { [SHORT]: timers[0] };
    delete s.at;
  };
  walk(out);
  return out;
}

/** What each step waits for, as the model says it: process → step → `after 3d`, `at startDay`. */
export type Timers = Record<string, Record<string, string>>;
const told = (t: { after?: string; at?: string }) => (t.after ? `after ${t.after}` : `at ${t.at}`);
export const timersOf = (m: Model): Timers =>
  Object.fromEntries(
    m.processes.map((p) => [
      p.name,
      Object.fromEntries(
        p.steps.flatMap((s) => {
          const t = s.deadline ?? s.wait;
          return t ? [[s.id, told(t)]] : [];
        }),
      ),
    ]),
  );

/**
 * Where a library's timers are not the model's. The paths run on copies whose timers pass at once, so none of them
 * would tell a wait of 30 days from one of 3: their lengths and the cells they read are compared here.
 */
export function timerFaults(timers: Timers, charts: Record<string, Json>): string[] {
  const out: string[] = [];
  for (const [name, chart] of Object.entries(charts)) {
    const want = { ...timers[name] };
    const walk = (s: Json) => {
      for (const c of s.states ?? []) walk(c);
      const has = [
        ...Object.keys(s.after ?? {}).map((after) => told({ after })),
        ...Object.keys(s.at ?? {}).map((at) => told({ at })),
      ].join(", ");
      if (has !== (want[s.key] ?? ""))
        out.push(
          `TIMER ${name}/${s.key} waits ${has || "for no timer"}, the model says ${want[s.key] ?? "none"}`,
        );
      delete want[s.key];
    };
    walk(chart);
    for (const [step, t] of Object.entries(want))
      out.push(`TIMER ${name}/${step} is no state, and the model says it waits ${t}`);
  }
  return out;
}

function main() {
  const [work, copy, mode] = process.argv.slice(2);
  const { short, timers } = JSON.parse(readFileSync(join(work, "logs/compile.json"), "utf8"));
  const timed: Record<string, string[]> = short.timed ?? {};
  if (!copy || !["waits", "deadlines", ...Object.keys(timed)].includes(mode)) {
    console.log("usage: short.ts <work> <copy> waits|deadlines|<path>");
    process.exit(2);
  }
  const charts: Record<string, Json> = {};
  rmSync(copy, { recursive: true, force: true });
  mkdirSync(join(copy, "paths"), { recursive: true });
  for (const part of ["processes", "fixtures"])
    if (existsSync(join(work, part)))
      cpSync(join(work, part), join(copy, part), { recursive: true });
  for (const p of readdirSync(join(copy, "processes"), { withFileTypes: true })) {
    if (!p.isDirectory()) continue;
    const file = join(copy, "processes", p.name, "process.fsm.json");
    charts[p.name] = JSON.parse(readFileSync(file, "utf8"));
    const mine = timed[mode]
      ?.filter((x) => x.startsWith(`${p.name}/`))
      .map((x) => x.slice(p.name.length + 1));
    const chart = shortened(
      charts[p.name],
      mode === "deadlines" || !!mine,
      mine ? [...mine, ...(short.only ?? [])] : short.only,
    );
    writeFileSync(file, `${JSON.stringify(chart, null, 2)}\n`);
  }
  const faults = timerFaults(timers ?? {}, charts);
  if (faults.length) console.log(faults.join("\n"));
  const skipped: string[] = [];
  for (const f of existsSync(join(work, "paths")) ? readdirSync(join(work, "paths")) : []) {
    const name = f.replace(/\.json$/, "");
    const at = name in timed ? name : short.expiry.includes(name) ? "deadlines" : "waits";
    if (at === mode) cpSync(join(work, "paths", f), join(copy, "paths", f));
    else skipped.push(`path \`${f.replace(/\.json$/, "")}\``);
  }
  // the mapping names only the paths this copy has
  const rows = readFileSync(join(work, "MAPPING.md"), "utf8").split("\n");
  const kept = rows.filter((l) => !skipped.some((name) => l.includes(name)));
  writeFileSync(join(copy, "MAPPING.md"), kept.join("\n"));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
