#!/usr/bin/env node
// queue.mjs <tier> <prompts> <sides> <runs> [at once]: runs what has no row yet, in an order that mixes the sides.
// Start it again after a restart: finished runs are left alone, a run broken off by the restart begins anew.
import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const [tier, prompts, sides, runs, atOnce = "4"] = process.argv.slice(2);
const list = [];
for (const n of runs.split(","))
  for (const p of prompts.split(",")) for (const s of sides.split("")) list.push([s, p, n, tier]);
const next = async () => {
  for (let x = list.shift(); x; x = list.shift())
    await new Promise((done) => {
      const p = spawn("node", [join(HERE, "run.mjs"), ...x], { stdio: ["ignore", "pipe", "pipe"] });
      let said = "";
      for (const s of [p.stdout, p.stderr]) s.on("data", (b) => (said += b));
      p.on("close", (code) => {
        appendFileSync(
          "/var/tmp/ev/queue.log",
          `${new Date().toISOString()} ${x.join(" ")} ${code}: ${said.trim().slice(-600)}\n`,
        );
        done();
      });
    });
};
await Promise.all(Array.from({ length: Number(atOnce) }, next));
appendFileSync(
  "/var/tmp/ev/queue.log",
  `${new Date().toISOString()} queue ${process.argv.slice(2).join(" ")} is through\n`,
);
