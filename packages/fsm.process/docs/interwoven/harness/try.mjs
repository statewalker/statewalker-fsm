// try.mjs [scenario.json] [--dump] [--until "5 days"]: bundled into a maker's folder with its world (see make.mjs).
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { playCase } from "./host.mjs";
import { play, silent } from "./play-world.mjs";
import { RUNTIMES } from "./runtimes.mjs";
import { iso, ms, START } from "./time.mjs";

const args = process.argv.slice(2);
const opt = (n) => (args.includes(n) ? args.splice(args.indexOf(n), 2)[1] : undefined);
const until = opt("--until");
const dump = args.includes("--dump");
const file = args.find((a) => !a.startsWith("--")) ?? "examples/1.json";
try {
  const scenario = JSON.parse(readFileSync(file, "utf8"));
  const [, form] = Object.entries(RUNTIMES).find(([, r]) => existsSync(r.file)) ?? [];
  if (!form) throw new Error("there is no program here yet");
  const code = await import(pathToFileURL(resolve(form.file)).href);
  const more = form.more && JSON.parse(readFileSync(form.more, "utf8"));
  const seen = await playCase({
    play,
    silent,
    scenario: { ...scenario, ...(until ? { until: START + ms(until) } : {}) },
    runtime: form.runtime(code, more),
  });
  const all = [
    ...seen.heard.map((e) => ({ at: e.at, text: `-> ${e.type} ${JSON.stringify(e.payload)}` })),
    ...seen.records.map((r) => ({
      at: r.at,
      text: `   ${r.op} ${JSON.stringify(r.input)}${Object.keys(r.answer).length > 1 || !r.answer.ok ? ` = ${JSON.stringify(r.answer)}` : ""}`,
    })),
  ].sort((a, b) => a.at - b.at);
  const lines = all.map((x) => `${iso(x.at)} ${x.text}`);
  console.log(
    lines.length > 260
      ? [...lines.slice(0, 200), `… ${lines.length - 260} lines …`, ...lines.slice(-60)].join("\n")
      : lines.join("\n"),
  );
  for (const p of new Set(seen.problems)) console.log(`PROBLEM: ${p}`);
  if (dump) console.log(JSON.stringify(seen.dump, null, 1).slice(0, 20000));
} catch (e) {
  console.log(`PROBLEM: ${e.stack?.split("\n").slice(0, 4).join("\n")}`);
}
process.exit(0);
