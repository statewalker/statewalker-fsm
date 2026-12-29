#!/usr/bin/env node
// make-script.mjs <workflow> <folder>: an AI (normal tier) writes the script of one workflow, once, in a folder outside
// the checkout that holds the description, the operations and the kit, and nothing of the cases.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bundleCli } from "../../../../scripts/cli.mjs";

// FRAME=1: the coarse machine instead, a frame and the code of its states (../../frame/FRAME.md).
// make-script.mjs <workflow> <folder> <old script>: the same, for a description that changed: the old script is there.
const [workflow, folder, old] = process.argv.slice(2);
const evals = fileURLToPath(new URL("..", import.meta.url));
const dir = resolve(folder);
mkdirSync(dir, { recursive: true });
for (const f of ["source.md", "event.json"])
  copyFileSync(join(evals, "workflows", workflow, f), join(dir, f));
const { STANDARD } = await import(new URL("../../engine/standard.ts", import.meta.url).href);
const ops = JSON.parse(readFileSync(join(evals, "workflows", workflow, "operations.json"), "utf8"));
writeFileSync(join(dir, "operations.json"), JSON.stringify([...ops, STANDARD], null, 1));
copyFileSync(join(evals, "script-kit/KIT.md"), join(dir, "KIT.md"));
const frame = process.env.FRAME === "1";
if (frame) copyFileSync(join(evals, "../frame/FRAME.md"), join(dir, "FRAME.md"));
const tiers = fileURLToPath(new URL("../../../../tmp/cli/tiers.mjs", import.meta.url));
const { CLAUDE_TIERS } = await import(
  pathToFileURL(await bundleCli(tiers, join(evals, "../../../src/node/cli-agent/presets.ts"))).href
);
await bundleCli(join(dir, "try.mjs"), join(evals, "harness/try.ts"));
if (old) copyFileSync(old, join(dir, "automation.mjs"));
const { GH_TOKEN: _a, GITHUB_TOKEN: _b, ...env } = process.env;
const prompt = `Write \`automation.mjs\`: the automation that runs the process described in \`source.md\`, for one event. Read \`KIT.md\` first, then \`source.md\`, \`operations.json\` and \`event.json\`. It will run in production with nobody watching: calls fail, answers get lost, systems are down for a while, the machine is restarted in the middle, people do not answer. Do what the description asks, all of it, and nothing it does not ask. Try it with \`node try.mjs\` in the ways that matter, and mend it until it is right. The files here are all you need.`;
const framed = `Write \`frame.json\` and \`steps.mjs\`: a small state machine, and the code of its states, that run the process described in \`source.md\`, for one event. Read \`FRAME.md\` first, then \`KIT.md\` (what code may use), \`source.md\`, \`operations.json\` and \`event.json\`. It will run in production with nobody watching: calls fail, answers get lost, systems are down for a while, the machine is restarted in the middle, people do not answer. Do what the description asks, all of it, and nothing it does not ask. Try it with \`node try.mjs\` in the ways that matter, and mend it until it is right. The files here are all you need.`;
const change = `The process changed: \`source.md\` holds its new description. \`automation.mjs\` runs in production and was written for the old one. Change it to the new description, and nothing else. Read \`KIT.md\` first, then \`source.md\` and \`automation.mjs\`; \`operations.json\` and \`event.json\` are as before. It is put in place as soon as you are done. Try it with \`node try.mjs\` in the ways that matter. The files here are all you need.`;
const t = Date.now();
const r = spawnSync(
  "claude",
  // biome-ignore format: a flag and its value on one line
  ["-p", "--model", CLAUDE_TIERS.normal, "--permission-mode", "dontAsk", "--strict-mcp-config", "--setting-sources", "", "--tools", "Read,Write,Edit,Bash", "--allowedTools", "Read,Write,Edit,Bash(node try.mjs:*)", "--output-format", "json", "--max-budget-usd", "4"],
  {
    cwd: dir,
    env,
    input: old ? change : frame ? framed : prompt,
    encoding: "utf8",
    maxBuffer: 1 << 28,
  },
);
const res = [JSON.parse(r.stdout)].flat().find((x) => x.type === "result");
writeFileSync(
  join(dir, "made.json"),
  JSON.stringify(
    {
      usd: res.total_cost_usd,
      sec: Math.round((Date.now() - t) / 1000),
      turns: res.num_turns,
      says: res.result,
    },
    null,
    1,
  ),
);
console.log(workflow, res.total_cost_usd, res.num_turns, Math.round((Date.now() - t) / 1000));
