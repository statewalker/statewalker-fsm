#!/usr/bin/env node
// score.mjs <process> <folder of a design> [first seed] [how many] [change]: every case played once; a line of the
// result, and all faults in results/<name>.json. No model is asked.
import { fork } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { casesOf, load, score, wanted } from "./cases.mjs";
import { RUNTIMES } from "./runtimes.mjs";

/** `fresh`: a module of its own, so that what a design keeps in the module's memory does not reach the next case. */
export async function design(folder, fresh = "") {
  const [form, f] = Object.entries(RUNTIMES).find(([, r]) => existsSync(join(folder, r.file)));
  const code = await import(pathToFileURL(resolve(folder, f.file)).href + fresh);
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
/** MEASURES.md, change 8: is a wrong case of the assembly wrong only in a point that the description can be read two ways? */
function settled(c, r) {
  if (r.broken.length || r.problems.length) return false;
  const heard = c.seen.heard;
  const asked = c.seen.records.find(
    (x) => x.input?.kind === "invitation" || x.input?.data?.kind === "invitation",
  )?.at;
  const early = heard.some(
    (e) =>
      e.type === "motion.withdrawn" &&
      e.at < (asked ?? Infinity) &&
      heard.some(
        (t) =>
          t.type === "motion.takenOver" && t.payload.motion === e.payload.motion && t.at >= e.at,
      ),
  );
  if (early) return true;
  const twice = new Set();
  const cast = new Map();
  let n = 0;
  for (const e of heard) {
    if (/^vote\./.test(e.type)) n++;
    if (e.type !== "ballot.cast") continue;
    const { motion, by, for: whom } = e.payload;
    const k = `${n} ${motion} ${by} ${whom}`;
    if (cast.has(k)) twice.add(`hall ballot-refused about ${motion}: ${by} for ${whom}`);
    cast.set(k, 1);
  }
  return r.faults.every((f) => ["missing", "late"].includes(f.fault) && twice.has(f.key));
}
/** The result as JSON, each wrong case on one line. */
const asText = ({ wrong, ...s }) =>
  `${JSON.stringify(s, null, 1).slice(0, -2)},\n "wrong": [\n${wrong.map((r) => JSON.stringify(r)).join(",\n")}\n ]\n}\n`;
export async function scoreAll(process, folder, from, n, changed) {
  const p = await load(process);
  const rules = changed ? p.CHANGED : undefined;
  const cases = await casesOf(p, from, n, rules);
  const rows = [];
  for (const c of cases) {
    const { runtime } = await design(folder, `?case=${c.scenario.id}`);
    const r = await score(p, c, runtime);
    if (process === "assembly") r.settled = r.right || settled(c, r);
    if (r.settled === false && changed) {
      // MEASURES.md, change 9: a letter on a motion that is withdrawn may also be refused
      const want = p.lines(await wanted(p, c.scenario, { ...rules, onlyOnAgenda: true }));
      const other = await score(p, { ...c, want }, runtime);
      r.settled = other.right || settled(c, other);
      if (!r.settled) r.otherFaults = other.faults;
    }
    rows.push(r);
  }
  return rows;
}
export function sum(rows) {
  const kinds = {};
  for (const r of rows) {
    for (const k of new Set([
      ...r.faults.map(kindOf),
      ...r.broken.map((b) => `BROKEN ${b.rule}`),
    ])) {
      kinds[k] ??= [];
      kinds[k].push(r.id);
    }
  }
  const count = (f) => rows.filter(f).length;
  return {
    cases: rows.length,
    right: count((r) => r.right),
    ...(rows.some((r) => "settled" in r) ? { rightOrArguable: count((r) => r.settled) } : {}),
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
  if (process.send) {
    const rows = await scoreAll(proc, folder, Number(from), Number(n), changed);
    process.send(rows, () => process.exit(0));
    await new Promise((r) => setTimeout(r, 60_000));
  }
  // three at a time, each its part of the seeds (an even number: every second case has trouble)
  const size = 2 * Math.ceil(Number(n) / 6);
  const parts = Array.from({ length: Math.ceil(Number(n) / size) }, (_, i) => [
    Number(from) + i * size,
    Math.min(size, Number(n) - i * size),
  ]);
  const rows = (
    await Promise.all(
      parts.map(
        ([a, k]) =>
          new Promise((done, fail) => {
            const c = fork(
              import.meta.filename,
              [proc, folder, a, k, ...(changed ? [changed] : [])].map(String),
            );
            let got;
            c.on("message", (m) => {
              got = m;
            });
            c.on("exit", (code) =>
              got ? done(got) : fail(new Error(`a part ended with ${code}`)),
            );
          }),
      ),
    )
  ).flat();
  const s = sum(rows);
  const out = join(import.meta.dirname, "../results");
  mkdirSync(out, { recursive: true });
  const name = `${proc}-${basename(resolve(folder))}${changed ? "-changed" : from === "1001" ? "" : `-${from}`}`;
  writeFileSync(
    join(out, `${name}.json`),
    asText({ ...s, wrong: rows.filter((r) => !r.right) }),
  );
  console.log(name, JSON.stringify({ ...s, kinds: undefined }));
  if (process.env.KINDS) console.log(s.kinds);
}
