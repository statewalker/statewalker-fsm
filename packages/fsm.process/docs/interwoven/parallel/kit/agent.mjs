// agent.mjs change <process> | make <process> <n>: a fresh maker in a folder of its own, without keys, cases or other designs.
// STRICT=1 adds GUIDE-strict.md, which demands the form.
// TIERS="small=…,normal=…" says which model a tier is, WORK is a folder outside the checkout. Each call is a line of cost.jsonl.
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const here = join(import.meta.dirname, "..");
const WORK = process.env.WORK;
const TIER = Object.fromEntries((process.env.TIERS ?? "").split(",").map((x) => x.split("=")));
const LOG = join(here, "cost.jsonl");
const LIMIT = 25;
const spent = () => (existsSync(LOG) ? readFileSync(LOG, "utf8").trim().split("\n").filter(Boolean).reduce((s, l) => s + JSON.parse(l).usd, 0) : 0);

export function claude(name, prompt, { tier = "normal", cwd, args = [], budget = 3 }) {
  if (!TIER[tier]) throw new Error(`TIERS does not say which model is ${tier}`);
  if (spent() + budget > LIMIT) throw new Error(`the budget is spent: $${spent().toFixed(2)}`);
  const env = { PATH: process.env.PATH, HOME: process.env.HOME };
  for (const [k, v] of Object.entries(process.env)) if (!/GITHUB|GH_TOKEN|NODE_OPTIONS/.test(k)) env[k] = v;
  const all = ["-p", "--model", TIER[tier], "--permission-mode", "dontAsk", "--strict-mcp-config", "--setting-sources", "", "--output-format", "json", "--no-session-persistence", "--max-budget-usd", String(budget), ...args];
  const t = Date.now();
  return new Promise((done, fail) => {
    const p = spawn("claude", all, { cwd, env });
    let said = "", err = "";
    p.stdout.on("data", (b) => (said += b));
    p.stderr.on("data", (b) => (err += b));
    p.on("close", () => {
      try {
        const r = [JSON.parse(said)].flat().find((x) => x.type === "result");
        const out = { name, tier, usd: Math.round(r.total_cost_usd * 1e4) / 1e4, sec: Math.round((Date.now() - t) / 1000), turns: r.num_turns, out: r.usage?.output_tokens };
        appendFileSync(LOG, `${JSON.stringify(out)}\n`);
        if (r.is_error) return fail(new Error(`${name}: ${r.subtype} ${String(r.result).slice(0, 300)}`));
        done({ ...out, value: r.structured_output, says: r.result ?? "" });
      } catch (e) {
        fail(new Error(`${name}: ${e.message}: ${said.slice(-300)} ${err.slice(-300)}`));
      }
    });
    p.stdin.end(prompt);
  });
}
function folder(proc, dir, { changed, program }) {
  if (existsSync(dir)) throw new Error(`${dir} is there already`);
  const P = join(here, "../processes", proc);
  mkdirSync(dir, { recursive: true });
  copyFileSync(join(P, "source.md"), join(dir, "source.md"));
  const events = JSON.parse(readFileSync(join(P, "events.json"), "utf8"));
  const operations = JSON.parse(readFileSync(join(P, "operations.json"), "utf8"));
  if (changed) {
    const c = JSON.parse(readFileSync(join(P, "change.json"), "utf8"));
    Object.assign(events, c.events);
    for (const [k, v] of Object.entries(c.operations)) operations[k].says += v;
    copyFileSync(join(P, "change.md"), join(dir, "change.md"));
  }
  const lines = (o) => `{\n${Object.entries(o).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`;
  writeFileSync(join(dir, "events.json"), lines(events));
  writeFileSync(join(dir, "operations.json"), lines(operations));
  let common = readFileSync(join(here, "../kit/COMMON.md"), "utf8")
    .replace(/Everything must be plain JavaScript[^\n]*/, "")
    .replace("- When a system is busy, or its answer is lost, `call` throws. Do not catch that: the host tries again by itself, after 10 seconds, 20 seconds, 40 seconds and so on.", "- When a system is busy, or its answer is lost, the host tries again by itself, after 10 seconds, 20 seconds, 40 seconds and so on. Your program only sees that the answer has not come yet; other events may come meanwhile.");
  if (proc === "assembly") common = common.replace("may be reported twice, late, or in another order than it happened.", "may be reported twice, or late.");
  writeFileSync(join(dir, "KIT.md"), `${common}\n${readFileSync(join(here, "GUIDE.md"), "utf8")}${process.env.STRICT ? readFileSync(join(here, "GUIDE-strict.md"), "utf8") : ""}`);
  cpSync(join(P, "examples"), join(dir, "examples"), { recursive: true });
  copyFileSync(join(import.meta.dirname, "facts.ts"), join(dir, "facts.ts"));
  cpSync(join(here, "example"), join(dir, "example"), { recursive: true });
  if (program) for (const x of ["library", "shared"]) cpSync(join(program, x), join(dir, x), { recursive: true });
  else for (const x of ["library", "shared"]) mkdirSync(join(dir, x));
  writeFileSync(join(dir, "try.mjs"), `import { spawnSync } from "node:child_process";
spawnSync("node", ["--experimental-transform-types", "--no-warnings", ${JSON.stringify(join(import.meta.dirname, "try.mjs"))}, "${proc}", import.meta.dirname, ...process.argv.slice(2)], { stdio: "inherit" });
`);
}
const TOOLS = ["--tools", "Read,Write,Edit,Bash", "--allowedTools", "Read,Write,Edit,Bash(node try.mjs:*)", "--disallowedTools", "Read(//home/**),Read(//root/**),Write(//home/**),Edit(//home/**)"];
const LIVE = "It will run in production with nobody watching: the same thing is reported twice, late or in the wrong order, calls fail, the machine stops in the middle, and many cases go on at the same time.";
const [what, proc, n] = process.argv.slice(2);
if (process.argv[1] === import.meta.filename) {
  const name = what === "change" ? `${proc}-changed` : `${proc}-made-${n}`;
  const dir = join(WORK, name);
  const old = join(here, proc);
  folder(proc, dir, { changed: what === "change", program: what === "change" ? old : undefined });
  const prompt = what === "change"
    ? "The process described in `source.md` has a new rule: `change.md`. The folders `library` and `shared` hold the program that runs in production; somebody else wrote it for the process without the new rule. Change it so that it does what the new rule asks, and leave everything else as it is. Read `KIT.md` first, then `source.md`, `change.md`, `events.json`, `operations.json`, `facts.ts` and the program. Try it with `node try.mjs`, with scenarios of your own, in the ways that matter: what is reported twice, late or in another order, a stop in the middle, and how the new rule meets the old ones. It is put in place as soon as you are done. The files here are all you need; `facts.ts` and `try.mjs` stay as they are."
    : `Write the program that runs the process described in \`source.md\`, in the folders \`library\` and \`shared\`. Read \`KIT.md\` first, then \`source.md\`, \`events.json\`, \`operations.json\` and \`facts.ts\`. ${LIVE} Do what the description asks, all of it, and nothing it does not ask. Try it with \`node try.mjs\` in the ways that matter, with scenarios of your own, and mend it until it is right. The files here are all you need; \`facts.ts\` and \`try.mjs\` stay as they are.`;
  const r = await claude(`${what} ${name}`, prompt, { cwd: dir, args: TOOLS, budget: Number(process.env.BUDGET ?? 4) });
  const out = join(here, "made", name);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const x of ["library", "shared"]) cpSync(join(dir, x), join(out, x), { recursive: true });
  const lines = { added: 0, removed: 0 };
  if (what === "change")
    for (const x of ["library", "shared"])
      for (const l of spawnSync("git", ["diff", "--no-index", "--numstat", join(old, x), join(out, x)], { encoding: "utf8" }).stdout.split("\n")) {
        const [a, b] = l.split("\t");
        lines.added += Number(a || 0);
        lines.removed += Number(b || 0);
      }
  writeFileSync(join(out, "made.json"), `${JSON.stringify({ usd: r.usd, sec: r.sec, turns: r.turns, lines, says: r.says }, null, 1)}\n`);
  console.log(`${name}: $${r.usd}, ${r.sec} s, ${r.turns} turns, +${lines.added} -${lines.removed}`);
}
