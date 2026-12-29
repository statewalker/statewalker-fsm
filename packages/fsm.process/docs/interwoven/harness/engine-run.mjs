#!/usr/bin/env node
// engine-run.mjs <process> <design C's folder> <first seed> <how many>: the same cases with the storylines on the
// engine, held against the small runtime: the same acts at the same times?
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = import.meta.dirname;
if (!process.env.BUNDLED) {
  // the engine's sources need a bundle (scripts/cli.mjs)
  const { bundleCli } = await import("../../../scripts/cli.mjs");
  const at = await bundleCli(
    fileURLToPath(new URL("../../../tmp/cli/on-engine.mjs", import.meta.url)),
    join(here, "on-engine.mjs"),
  );
  const { engineStore } = await import(pathToFileURL(at).href);
  const { casesOf, load } = await import("./cases.mjs");
  const { playCase } = await import("./host.mjs");
  const { memoryStore, stage } = await import("./stage.mjs");
  const [proc, folder, from = "1001", n = "10"] = process.argv.slice(2);
  const p = await load(proc);
  const play = JSON.parse(readFileSync(join(folder, "play.json"), "utf8"));
  const code = await import(pathToFileURL(resolve(folder, "scenes.mjs")).href);
  const total = {
    cases: 0,
    same: 0,
    differ: [],
    runs: 0,
    answers: 0,
    restarts: 0,
    ms: 0,
    smallMs: 0,
  };
  for (const c of await casesOf(p, Number(from), Number(n))) {
    const go = (open) =>
      playCase({
        play: p.play,
        silent: p.silent,
        scenario: c.scenario,
        runtime: stage(code, play, open),
      });
    const t = performance.now();
    const small = await go(memoryStore);
    total.smallMs += performance.now() - t;
    const home = mkdtempSync(join(tmpdir(), "stage-"));
    const trace = { runs: 0, answers: 0, restarts: 0, ms: 0 };
    let store;
    const big = await go(async (...a) => (store = await engineStore(home, trace)(...a)));
    await store.close();
    rmSync(home, { recursive: true, force: true });
    const line = (s) => JSON.stringify(s.records.map((r) => [r.at, r.op, r.input]));
    total.cases++;
    if (line(small) === line(big)) total.same++;
    else total.differ.push(c.scenario.id);
    for (const k of Object.keys(trace)) total[k] += trace[k];
  }
  total.ms = Math.round(total.ms);
  total.smallMs = Math.round(total.smallMs);
  total.msForOneMove = Math.round(total.ms / total.answers);
  writeFileSync(
    join(here, "../results", `engine-${proc}-${from}.json`),
    JSON.stringify(total, null, 1),
  );
  console.log(total);
  process.exit(0);
}
