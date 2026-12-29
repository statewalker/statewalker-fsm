// run.mjs <checkout|assembly> <folder> <first seed> <how many> [change] [first-key]: the generated cases of the earlier
// experiment, on the engine. Three at a time; results/<name>.json. DUMP=1 with one case prints what happened.
import { fork } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const KEY = process.env.KEY ?? "../.."; // another folder with the harness, processes and key of an earlier commit
const { casesOf, load, score, wanted } = await import(`${KEY}/harness/cases.mjs`);
const { sum } = await import("../../harness/score.mjs");
const { START } = await import("../../harness/time.mjs");
const { runtime } = await import("./host.mjs");
const { build } = await import("./build.mjs");
const { settle } = await import("./settled.mjs");

export async function library(folder) {
  const { valid, bundles, text } = await build(folder);
  if (!valid) throw new Error(text.filter((t) => t.startsWith("error")).join("\n"));
  const names = bundles.map((b) => b.manifest.name);
  const root = names.find((n) => !bundles.some((b) => Object.keys(b.manifest.spawns ?? {}).includes(n)));
  return { bundles, root };
}
if (process.argv[1] === import.meta.filename) {
  const [proc, folder, from = "1", n = "1", changed] = process.argv.slice(2);
  if (process.send) {
    const p = await load(proc);
    const { bundles, root } = await library(folder);
    const rules = changed ? p.CHANGED : undefined;
    for (const c of await casesOf(p, Number(from), Number(n), rules)) {
      const t = performance.now();
      const r = await score(p, c, runtime(bundles, root));
      if (proc === "assembly") await settle(p, c, r, rules, runtime(bundles, root));
      r.ms = Math.round(performance.now() - t);
      process.send(r);
    }
    process.disconnect();
  } else if (process.env.DUMP) {
    const p = await load(proc);
    const { bundles, root } = await library(folder);
    const [c] = await casesOf(p, Number(from), 1 + Number(process.env.TROUBLE ?? 0), changed ? p.CHANGED : undefined).then((l) => l.slice(-1));
    const { playCase } = await import("../../harness/host.mjs");
    const seen = await playCase({ play: p.play, silent: p.silent, scenario: c.scenario, runtime: runtime(bundles, root) });
    const h = (t) => ((t - START) / 36e5).toFixed(2).padStart(8);
    const all = [...seen.heard.map((e) => [e.at, `  <- ${e.type} ${JSON.stringify(e.payload)}`]), ...seen.records.map((r) => [r.at, `-> ${r.op} ${JSON.stringify(r.input)} ${r.answer.ok ? "" : JSON.stringify(r.answer)}`])];
    for (const [at, l] of all.sort((a, b) => a[0] - b[0])) console.log(h(at), l);
    console.log(seen.dump?.join("\n"), "\n", seen.problems, c.scenario.faults ?? "");
    console.log(await score(p, c, runtime(bundles, root)));
    process.exit(0);
  } else {
    const name = `${process.env.NAME ?? `${proc}-${basename(resolve(folder))}`}-${from}${changed ? "-changed" : ""}`;
    const out = join(import.meta.dirname, "../results");
    mkdirSync(out, { recursive: true });
    const log = join(out, `${name}.jsonl`); // each case as it comes, so that a run cut short goes on
    const rows = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
    const size = 10;
    const parts = Array.from({ length: Math.ceil(Number(n) / size) }, (_, i) => Number(from) + i * size).filter(
      (a) => !rows.some((r) => r.part === a && r.done),
    );
    const one = async () => {
      for (let a = parts.shift(); a !== undefined; a = parts.shift())
        await new Promise((done, fail) => {
          const c = fork(import.meta.filename, [proc, folder, String(a), String(Math.min(size, Number(from) + Number(n) - a)), ...(changed ? [changed] : [])]);
          const got = [];
          c.on("message", (r) => got.push(r));
          c.on("exit", (code) => {
            if (code !== 0) return fail(new Error(`part ${a} ended with ${code}`)); // null: killed
            got.push({ part: a, done: true });
            rows.push(...got);
            appendFileSync(log, got.map((r) => `${JSON.stringify(r)}\n`).join(""));
            done();
          });
        });
    };
    await Promise.all([one(), one(), one(), one()].slice(0, Number(process.env.AT_ONCE ?? 4)));
    const cases = rows.filter((r) => r.id).sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
    const s = { ...sum(cases), stops: cases.reduce((x, r) => x + r.stops, 0), msForACase: Math.round(cases.reduce((x, r) => x + r.ms, 0) / cases.length) };
    writeFileSync(join(out, `${name}.json`), `${JSON.stringify({ ...s, wrong: cases.filter((r) => !r.right) }, null, 1)}\n`);
    console.log(name, JSON.stringify({ ...s, kinds: undefined }));
    if (process.env.KINDS) console.log(s.kinds);
  }
}
