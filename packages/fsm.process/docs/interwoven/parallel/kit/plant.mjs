// plant.mjs: the 16 faults of the earlier experiment planted in the checkout by an AI that is told nothing of the table.
// Then: does the build or the table say something new, before anything runs? And how many of 100 cases go wrong?
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { claude } from "./agent.mjs";
import { build } from "./build.mjs";
import { readParallel } from "./library.mjs";
import { table } from "./table.mjs";

const here = join(import.meta.dirname, "..");
const old = readFileSync(join(here, "../harness/plant.mjs"), "utf8");
const FAULTS = new Function(`return ${old.slice(old.indexOf("FAULTS = [") + 9, old.indexOf("];") + 1)}`)();
const slips = [...FAULTS, ...JSON.parse(readFileSync(join(here, "../made/planted/stage-1-new.json"), "utf8")).slips];
const out = join(here, "results/planted.json");
const from = join(here, "checkout");
const text = { type: "string" };
const obj = (properties, required = Object.keys(properties)) => ({ type: "object", additionalProperties: false, required, properties });
const list = (items) => ({ type: "array", items });
if (!existsSync(out)) {
  const files = Object.entries(readParallel(from)).filter(([f]) => !f.includes("/lib/")).map(([f]) => `library/${f}`);
  const body = [...files, "shared/conditions.ts", "shared/mail.ts"].map((f) => `--- ${f}\n${readFileSync(join(from, f), "utf8")}`).join("\n\n");
  const work = join(process.env.WORK, "plant");
  mkdirSync(work, { recursive: true });
  const schema = obj({ versions: list(obj({ n: { type: "integer" }, applies: { type: "boolean" }, why: text, edits: list(obj({ file: text, find: text, replace: text })) })) });
  const r = await claude("plant checkout", `Below is a program that runs a web shop's process: a library of processes (charts, triggers, handlers) and the conditions they share. For a test of review tools, make ${slips.length} faulty versions of it, each with exactly one fault, each on its own from the original. Plant each fault the way it would be there if its writer had made that mistake while writing: where a case "was not thought of", the part that deals with it is missing (the event, the transition, the condition, the clock), and nothing in the program points to the gap. So take out what would then not be there, in every file, unless something else uses it. The program must still load. Do not add comments. Give each version as edits: \`file\`, \`find\` (a text that is there exactly once in that file, copied to the letter) and \`replace\`. If a fault can not be made in this program, say \`applies: false\` and why, with no edits.

The faults:
${slips.map((f, i) => `${i + 1}. ${f}`).join("\n")}

The files, with facts.ts, the small helpers, first:

--- facts.ts
${readFileSync(join(here, "kit/facts.ts"), "utf8")}

${body}`, { cwd: work, args: ["--tools", "", "--json-schema", JSON.stringify(schema)], budget: 3 });
  writeFileSync(out, `${JSON.stringify({ usd: r.usd, versions: r.value.versions }, null, 1)}\n`);
}
const kept = JSON.parse(readFileSync(out, "utf8"));
const say = async (dir) => {
  const b = await build(dir);
  const t = b.valid ? await table(dir) : { forgotten: [], untaken: [], reacts: [] };
  return { build: b.text, forgotten: t.forgotten, untaken: t.untaken, rows: t.reacts.map((r) => `${r.process}/${r.state} ${r.event}: ${r.condition} → ${r.to}`) };
};
const before = await say(from);
const more = (now, k) => now[k].filter((x) => !before[k].includes(x));
for (const v of kept.versions.filter((x) => x.applies && !x.found)) {
  const dir = join(process.env.WORK, "planted", `v${v.n}`);
  rmSync(dir, { recursive: true, force: true });
  cpSync(from, dir, { recursive: true });
  try {
    for (const e of v.edits) {
      const s = readFileSync(join(dir, e.file), "utf8");
      if (s.split(e.find).length !== 2) throw new Error(`${e.file}: "${e.find.slice(0, 60)}" is not there once`);
      writeFileSync(join(dir, e.file), s.replace(e.find, () => e.replace));
    }
    const now = await say(dir);
    v.found = { build: more(now, "build"), forgotten: more(now, "forgotten"), untaken: more(now, "untaken"), rowsGone: before.rows.filter((r) => !now.rows.includes(r)) };
    if (!now.rows.length) v.found.rowsGone = ["it does not build"];
    else {
      const name = `planted-${v.n}`;
      spawnSync("node", [join(here, "kit/run.mjs"), "checkout", dir, "1001", "100"], { env: { ...process.env, NAME: name }, timeout: 120_000 });
      const at = join(here, `results/${name}-1001.json`);
      if (existsSync(at)) { v.casesWrong = 0 + JSON.parse(readFileSync(at, "utf8")).wrong.length; rmSync(at); rmSync(`${at}l`, { force: true }); }
    }
  } catch (e) {
    v.trouble = e.message;
  }
  writeFileSync(out, `${JSON.stringify(kept, null, 1)}\n`);
  console.log(v.n, v.trouble ?? JSON.stringify({ build: v.found.build.length, forgotten: v.found.forgotten, untaken: v.found.untaken, rowsGone: v.found.rowsGone.length, wrong: v.casesWrong }));
}
