#!/usr/bin/env node
import { spawnSync } from "node:child_process";
// plant.mjs <design> …: the same eight faults planted in each checkout design (by an AI that is told nothing of the checks), then
// what finds them: beforehand (check.mjs for C; syntax and type checker for A, B, D), and the generated cases, by running.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { casesOf, load, score } from "./cases.mjs";
import { check } from "./check.mjs";
import { arr, ask, obj, text, WORK } from "./claude.mjs";
import { RUNTIMES } from "./runtimes.mjs";
import { design } from "./score.mjs";

const root = join(import.meta.dirname, "..");
export const FAULTS = [
  "Money that is confirmed after the order was given up (dropped) was not thought of: nothing happens then.",
  "That an older request, rejected before, is confirmed after all while a newer one is open was not thought of: such a confirmation leads to nothing.",
  "The order is given up 14 days after the first request, not 4.",
  "Nobody thought of giving up when no money comes: there is no such limit at all.",
  "When the customer cancels before the money came, the goods are not set free.",
  "That 'collected' can be reported after 'delivered' was not thought of: the customer still gets on-its-way.",
  "When a customer asks to close the account, it is not looked at that a parcel was delivered less than 14 days ago: the account is closed although that time is not over.",
  "That a second payment for the same basket can arrive after the order was bought was not thought of: the second payment is kept and nothing happens.",
];
const PLANT = (
  files,
) => `Below is a program that runs a web shop's process. For a test of review tools, make eight faulty versions of it, each with exactly one fault, each on its own from the original. Plant each fault the way it would be there if its writer had made that mistake while writing: where a case "was not thought of", the part that deals with it is missing (the branch, the outcome, the rule, the clock), and nothing in the program points to the gap. The program must still load. Do not add comments. Give each version as edits: \`file\`, \`find\` (a text that is there exactly once, copied to the letter) and \`replace\`.

The faults:
${FAULTS.map((f, i) => `${i + 1}. ${f}`).join("\n")}

${files}`;
const SCHEMA = obj({
  versions: arr(
    obj({ n: { type: "integer" }, edits: arr(obj({ file: text, find: text, replace: text })) }),
  ),
});

async function plant(id) {
  const form = id
    .split(/-(?=\d+$)/)[0]
    .replace("+", "")
    .replace("small-", "");
  const f = RUNTIMES[form];
  const files = [f.file, f.more].filter(Boolean);
  const from = join(root, "made/checkout", id);
  const body = files.map((x) => `--- ${x}\n${readFileSync(join(from, x), "utf8")}`).join("\n\n");
  const { value } = await ask(`plant ${id}`, PLANT(body), SCHEMA, { budget: 1.5 });
  const p = await load("checkout");
  const cases = (await casesOf(p, 1001, 200)).filter((_, i) => i % 2 === 0);
  const events = Object.keys(
    JSON.parse(readFileSync(join(root, "processes/checkout/events.json"), "utf8")),
  );
  const types = (dir) => {
    const r = spawnSync(
      process.execPath,
      [
        join(root, "../../node_modules/typescript/bin/tsc"),
        "--allowJs",
        "--checkJs",
        "--noEmit",
        "--strict",
        "false",
        "--noUnusedLocals",
        "--target",
        "es2024",
        "--module",
        "nodenext",
        "--moduleResolution",
        "nodenext",
        join(dir, f.file),
      ],
      { encoding: "utf8" },
    );
    return r.stdout
      .split("\n")
      .filter((l) => /error TS/.test(l))
      .map((l) => l.replace(/^.*?\(\d+,\d+\): /, ""));
  };
  const said = async (dir) => {
    const out = types(dir);
    if (form !== "stage") return { problems: out, notes: [] };
    const code = await import(pathToFileURL(join(dir, "scenes.mjs")).href);
    const r = check(JSON.parse(readFileSync(join(dir, "play.json"), "utf8")), events, code);
    return { problems: [...out, ...r.problems], notes: r.notes };
  };
  const before = await said(from);
  const rows = [];
  for (const v of value.versions) {
    const dir = join(WORK, "plant", id, String(v.n));
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    for (const x of files) copyFileSync(join(from, x), join(dir, x));
    let bad = "";
    for (const e of v.edits) {
      const at = join(dir, e.file);
      const s = readFileSync(at, "utf8");
      if (s.split(e.find).length !== 2)
        bad = `"${e.find.slice(0, 60)}" is there ${s.split(e.find).length - 1} times`;
      writeFileSync(
        at,
        s.replace(e.find, () => e.replace),
      );
    }
    const row = { design: id, n: v.n, edits: v.edits.length };
    if (bad) rows.push({ ...row, bad });
    else
      try {
        const now = await said(dir);
        const fresh = (k) => now[k].filter((x) => !before[k].includes(x));
        const { runtime } = await design(dir);
        let wrong = 0;
        for (const c of cases) wrong += !(await score(p, c, runtime)).right;
        rows.push({
          ...row,
          beforehand: fresh("problems").slice(0, 4),
          notes: fresh("notes").slice(0, 3),
          casesWrong: wrong,
          of: cases.length,
        });
      } catch (e) {
        rows.push({ ...row, bad: e.message });
      }
    console.log(JSON.stringify(rows.at(-1)).slice(0, 700));
  }
  mkdirSync(join(root, "made/planted"), { recursive: true });
  writeFileSync(join(root, "made/planted", `${id}.json`), JSON.stringify(value.versions, null, 1));
  writeFileSync(join(root, "results", `planted-${id}.json`), JSON.stringify(rows, null, 1));
}
for (const id of process.argv.slice(2)) await plant(id);
