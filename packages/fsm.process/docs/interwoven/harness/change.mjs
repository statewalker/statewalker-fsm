#!/usr/bin/env node
import { spawnSync } from "node:child_process";
// change.mjs <process>/<design>-<n> …: the new rule, given to a fresh maker with one finished design.
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { claude, pool, WORK } from "./claude.mjs";
import { folder } from "./make.mjs";
import { RUNTIMES } from "./runtimes.mjs";

const root = join(import.meta.dirname, "..");
// SMALL=<n>: the same change made by the small tier, the n-th time: made/<process>/<design>-changed-small-<n>
const small = process.env.SMALL ? `-small-${process.env.SMALL}` : "";
async function change(name) {
  const [proc, id] = name.split("/");
  const form = id
    .split(/-(?=\d+$)/)[0]
    .replace("+", "")
    .replace("small-", "");
  const old = join(root, "made", proc, id);
  const out = join(root, "made", proc, `${id}-changed${small}`);
  if (existsSync(join(out, "made.json"))) return console.log(`${name}: is changed`);
  const dir = join(WORK, "change", proc, id.replace("+", "p") + small);
  await folder(proc, form, dir, { changed: true });
  const f = RUNTIMES[form];
  const files = [f.file, f.more].filter(Boolean);
  for (const x of files) copyFileSync(join(old, x), join(dir, x));
  const check = form === "stage";
  const prompt = `The process described in \`source.md\` has a new rule: \`change.md\`. ${files.map((x) => `\`${x}\``).join(" and ")} ${files.length > 1 ? "hold" : "holds"} the program that runs in production; somebody else wrote it for the process without the new rule. Change it so that it does what the new rule asks, and leave everything else as it is. Read \`KIT.md\` first, then \`source.md\`, \`change.md\`, \`events.json\`, \`operations.json\` and the program. Try it with \`node try.mjs\`, with scenarios of your own, in the ways that matter: what is reported twice, late or in another order, a stop in the middle, and how the new rule meets the old ones.${check ? " Keep `node check.mjs` at `play: ok`." : ""} It is put in place as soon as you are done. The files here are all you need.`;
  const tools = [
    "--tools",
    "Read,Write,Edit,Bash",
    "--allowedTools",
    `Read,Write,Edit,Bash(node try.mjs:*)${check ? ",Bash(node check.mjs:*)" : ""}`,
    "--disallowedTools",
    "Read(//home/**),Read(//root/**)",
  ];
  const r = await claude(`change ${name}${small}`, prompt, {
    cwd: dir,
    args: tools,
    budget: 2,
    tier: small ? "small" : "normal",
  });
  mkdirSync(out, { recursive: true });
  const lines = { added: 0, removed: 0 };
  for (const x of files) {
    copyFileSync(join(dir, x), join(out, x));
    const d = spawnSync("git", ["diff", "--no-index", "--numstat", join(old, x), join(out, x)], {
      encoding: "utf8",
    }).stdout.split("\t");
    lines.added += Number(d[0] || 0);
    lines.removed += Number(d[1] || 0);
  }
  writeFileSync(
    join(out, "made.json"),
    JSON.stringify(
      { usd: Math.round(r.usd * 100) / 100, sec: r.sec, turns: r.turns, lines, says: r.text },
      null,
      1,
    ),
  );
  console.log(
    `${name}${small}: changed, $${r.usd.toFixed(2)}, ${r.sec} s, +${lines.added} -${lines.removed}`,
  );
}
await pool(process.argv.slice(2), 2, change);
