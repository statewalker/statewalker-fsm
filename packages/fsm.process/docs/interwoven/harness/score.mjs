#!/usr/bin/env node
// score.mjs <process> <folder of a design> [first seed] [how many] [change]: every case played once; a line of the
// result, and all faults in results/<name>.json. No model is asked.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { casesOf, load, score } from "./cases.mjs";
import { RUNTIMES } from "./runtimes.mjs";

export async function design(folder) {
  const [form, f] = Object.entries(RUNTIMES).find(([, r]) => existsSync(join(folder, r.file)));
  const code = await import(pathToFileURL(resolve(folder, f.file)).href);
  return {
    form,
    runtime: f.runtime(code, f.more && JSON.parse(readFileSync(join(folder, f.more), "utf8"))),
  };
}
/** A fault without the names of this case: what kind it is. */
export const kindOf = (f) =>
  `${f.fault} ${f.key}`
    .replace(/: \d+ yes.*$/, "")
    .replace(/\b[a-z]+@mail\.example/g, "someone")
    .replace(/\(.*\)/, "")
    .replace(/(agenda|minutes): .*/, "$1")
    .replace(/: m\d+ for m\d+/, "")
    .replace(/\b[mtb]\d+\b/g, "_")
    .replace(/p-_-\d/g, "_")
    .replace(/, \d+/g, "")
    .trim();
export async function scoreAll(process, folder, from, n, changed) {
  const p = await load(process);
  const rules = changed ? p.CHANGED : undefined;
  const cases = await casesOf(p, from, n, rules);
  const { runtime } = await design(folder);
  const rows = [];
  for (const c of cases) rows.push(await score(p, c, runtime));
  return rows;
}
export function sum(rows) {
  const kinds = {};
  for (const r of rows) {
    for (const k of new Set([...r.faults.map(kindOf), ...r.broken.map((b) => `BROKEN ${b.rule}`)]))
      (kinds[k] ??= []).push(r.id);
  }
  const count = (f) => rows.filter(f).length;
  return {
    cases: rows.length,
    right: count((r) => r.right),
    rightPlain: `${count((r) => r.right && !r.tags.includes("trouble"))}/${count((r) => !r.tags.includes("trouble"))}`,
    grave: count((r) => r.broken.length || r.faults.some((f) => f.grave)),
    broken: count((r) => r.broken.length),
    problems: count((r) => r.problems.length),
    kinds: Object.fromEntries(
      Object.entries(kinds)
        .sort((a, b) => b[1].length - a[1].length)
        .map(([k, v]) => [k, `${v.length}: ${v.slice(0, 4).join(" ")}`]),
    ),
  };
}
if (process.argv[1] === import.meta.filename) {
  const [proc, folder, from = "1001", n = "200", changed] = process.argv.slice(2);
  const rows = await scoreAll(proc, folder, Number(from), Number(n), changed);
  const s = sum(rows);
  const out = join(import.meta.dirname, "../results");
  mkdirSync(out, { recursive: true });
  const name = `${proc}-${basename(resolve(folder))}${changed ? "-changed" : from === "1001" ? "" : `-${from}`}`;
  writeFileSync(
    join(out, `${name}.json`),
    JSON.stringify({ ...s, wrong: rows.filter((r) => !r.right) }, null, 1),
  );
  console.log(name, JSON.stringify({ ...s, kinds: undefined }));
  if (process.env.KINDS) console.log(s.kinds);
}
