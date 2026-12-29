#!/usr/bin/env node
// collect.mjs [root] [name]: scores every finished run again from what it left, and writes results/<tier>[-<name>].jsonl.
// So a key that was at fault is put right for all sides alike without running an agent again.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { check } from "../keys/key.mjs";
import { costOf } from "./cost.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] ?? "/var/tmp/ev/runs";
for (const tier of readdirSync(root)) {
  const rows = [];
  for (const side of readdirSync(join(root, tier)))
    for (const run of readdirSync(join(root, tier, side))) {
      const dir = join(root, tier, side, run);
      if (!existsSync(join(dir, "row.json"))) continue;
      const row = JSON.parse(readFileSync(join(dir, "row.json"), "utf8"));
      const events = existsSync(join(dir, "events.json"))
        ? JSON.parse(readFileSync(join(dir, "events.json"), "utf8"))
        : [];
      // what was gone when a question was asked is only known to the run itself
      const asked = row.checks.find((c) => c.name === "nothing was gone before the first question");
      const questions = events
        .filter((e) => e.what === "question")
        .map((e) => ({ ...e, gone: asked?.ok ? [] : ["something"] }));
      const checks = check(row.prompt, join(dir, "work"), {
        questions,
        measurements: row.measurements ?? 0,
      });
      const cost = costOf(dir, tier);
      const { checks: _, ...rest } = row;
      if (side !== "c" && side !== "d") delete rest.adapter;
      const now = {
        ...rest,
        right: checks.every((c) => c.ok),
        held: `${checks.filter((c) => c.ok).length}/${checks.length}`,
        broken: checks.filter((c) => !c.ok).map((c) => c.name),
        usd: cost.usd,
      };
      if (now.held !== row.held) console.log(`${dir}: ${row.held} → ${now.held}`);
      writeFileSync(join(dir, "row.json"), JSON.stringify({ ...now, checks }, null, 1));
      rows.push(now);
    }
  const order = (r) => `${r.prompt} ${r.side} ${r.n}`;
  rows.sort((a, b) => (order(a) < order(b) ? -1 : 1));
  writeFileSync(
    join(HERE, `../results/${tier}${process.argv[3] ? `-${process.argv[3]}` : ""}.jsonl`),
    rows.map((r) => `${JSON.stringify(r)}\n`).join(""),
  );
}
