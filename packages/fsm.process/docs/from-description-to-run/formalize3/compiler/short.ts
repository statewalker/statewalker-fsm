// short.ts <work> <copy> waits|deadlines: a test copy of a compiled library in which the timers a generated
// path takes pass at once, so a wait of three days is tested in seconds. The library itself keeps its timers.
//   waits      every pure wait (a leaf only its timer moves on); the paths where no form's deadline passes
//   deadlines  the forms' deadlines too; only the paths where one passes (logs/compile.json `short.expiry`)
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
import type { Json } from "./model.ts";

/** Long enough for a scripted answer to come first, short enough to wait for. */
export const SHORT = "1500ms";

/** A chart with its pure waits passing at once, and with `deadlines` its forms' deadlines too. */
export function shortened(chart: Json, deadlines: boolean): Json {
  const out = structuredClone(chart);
  const walk = (s: Json) => {
    for (const c of s.states ?? []) walk(c);
    const timers = [...Object.values(s.after ?? {}), ...Object.values(s.at ?? {})];
    if (s.states?.length || !timers.length) return;
    // the compiler writes a timer nothing but the clock can send as a rule that never holds
    const pure = (s.events ?? []).some((r: Json) => r.when === "false" && timers.includes(r.event));
    if (!pure && !deadlines) return;
    s.after = { [SHORT]: timers[0] };
    delete s.at;
  };
  walk(out);
  return out;
}

function main() {
  const [work, copy, mode] = process.argv.slice(2);
  if (!copy || !["waits", "deadlines"].includes(mode)) {
    console.log("usage: short.ts <work> <copy> waits|deadlines");
    process.exit(2);
  }
  const { short } = JSON.parse(readFileSync(join(work, "logs/compile.json"), "utf8"));
  rmSync(copy, { recursive: true, force: true });
  mkdirSync(join(copy, "paths"), { recursive: true });
  for (const part of ["processes", "fixtures"])
    if (existsSync(join(work, part)))
      cpSync(join(work, part), join(copy, part), { recursive: true });
  for (const p of readdirSync(join(copy, "processes"), { withFileTypes: true })) {
    if (!p.isDirectory()) continue;
    const file = join(copy, "processes", p.name, "process.fsm.json");
    const chart = shortened(JSON.parse(readFileSync(file, "utf8")), mode === "deadlines");
    writeFileSync(file, `${JSON.stringify(chart, null, 2)}\n`);
  }
  const skipped: string[] = [];
  for (const f of readdirSync(join(work, "paths"))) {
    const expires = short.expiry.includes(f.replace(/\.json$/, ""));
    if (expires === (mode === "deadlines")) cpSync(join(work, "paths", f), join(copy, "paths", f));
    else skipped.push(`path \`${f.replace(/\.json$/, "")}\``);
  }
  // the mapping names only the paths this copy has
  const rows = readFileSync(join(work, "MAPPING.md"), "utf8").split("\n");
  const kept = rows.filter((l) => !skipped.some((name) => l.includes(name)));
  writeFileSync(join(copy, "MAPPING.md"), kept.join("\n"));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
