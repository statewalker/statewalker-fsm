// screen.ts <variant> <scenario> <out>: the model writer's first draft under one mutation, checked by the frozen
// formalizer; no owner, no review, no fix round. Prints one JSON line of what it cost and what is wrong with it.
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { type AgentCall, scriptedAdapter } from "../../../../src/agents/index.ts";
import { cliAdapter } from "../../../../src/node/index.ts";
import { formalize } from "../../formalize3/formalize.ts";
import { layered } from "./layers.ts";
import { numbered, VARIANTS } from "./variants.ts";

const [name, scenario, out] = process.argv.slice(2);
// `g-<variant>`: the variant starts from the ground a grilling session settled (grill.mjs)
// `gs-<variant>`: from the short session's
const [, prefix] = /^(gs?)-/.exec(name) ?? [];
const grilled = prefix !== undefined;
const v = VARIANTS[grilled ? name.slice(prefix.length + 1) : name];
const EVALS = process.env.EVALS_DIR!;
mkdirSync(out, { recursive: true });
const source = join(out, "source.md");
const ground = grilled
  ? readFileSync(
      join(process.env.GROUND_DIR! + (prefix === "gs" ? "-short" : ""), scenario, "ground.md"),
      "utf8",
    )
  : "";
writeFileSync(
  source,
  readFileSync(join(EVALS, "scenarios", scenario, "source.md"), "utf8") +
    (ground &&
      `\n\n# What its owner settled in an interview\n\nThis holds as the text above does; "(owner)" marks what the text leaves open.\n\n${ground.replace(/^#/gm, "##")}`),
);
const target = join(out, "out");
const tmp = join(out, "tmp");
mkdirSync(tmp, { recursive: true });
const cli = cliAdapter({ preset: "claude", tmpDir: tmp });
const dec = new TextDecoder();
const enc = new TextEncoder();
const read = async (c: AgentCall, p: string) => {
  let t = "";
  if (await c.files.exists(p))
    for await (const b of c.files.read(p)) t += dec.decode(b, { stream: true });
  return t;
};
/** The run's files with others laid over them (null: not there). Only model.json is handed back to the run. */
const overlay = (base: AgentCall["files"], over: Record<string, string | null>) => {
  const at = (p: string) => p.replace(/^\/+/, "");
  return {
    ...base,
    async *list(path: string, options?: object) {
      for await (const e of base.list(path, options as never)) if (!(at(e.path) in over)) yield e;
      for (const [p, t] of Object.entries(over))
        if (t !== null)
          yield {
            path: `/${p}`,
            name: p.split("/").pop(),
            kind: "file",
            size: enc.encode(t).length,
          };
    },
    async *read(path: string, options?: object) {
      const t = over[at(path)];
      if (typeof t === "string") yield enc.encode(t);
      else for await (const b of base.read(path, options as never)) yield b;
    },
    // a file laid over is the writer's own: its removal is none of the run's
    remove: async (path: string) => (at(path) in over ? true : base.remove(path)),
    exists: async (path: string) =>
      at(path) in over ? over[at(path)] !== null : base.exists(path),
    async write(path: string, content: never) {
      if (at(path) === "model.json") return base.write(path, content);
      const bytes: Uint8Array[] = [];
      for await (const b of content as AsyncIterable<Uint8Array>) bytes.push(b);
      mkdirSync(join(out, "left"), { recursive: true });
      writeFileSync(join(out, "left", at(path).replaceAll("/", "_")), Buffer.concat(bytes));
    },
  } as never as AgentCall["files"];
};
const log = join(out, "checks.txt");
let sec = 0;
let done = false;
let spent: Awaited<ReturnType<typeof layered>> | undefined;

async function* model(call: AgentCall, options: { signal: AbortSignal }) {
  const paths = [
    "kit/GUIDE.md",
    "kit/model.schema.json",
    "kit/talk/source.md",
    "kit/talk/model.json",
    "kit/check.mjs",
    "source.md",
  ];
  const files: Record<string, string> = {};
  for (const p of paths) files[p] = await read(call, `/${p}`);
  const next: Record<string, string | null> = { ...(v.kit?.(files, scenario) ?? {}) };
  if (name.endsWith("numbered"))
    next["kit/sentences.json"] = JSON.stringify(numbered(files["source.md"]).said);
  next["kit/check0.mjs"] = files["kit/check.mjs"];
  next["kit/check.mjs"] = `// Checks the model, in the folder it is run from.
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
${v.convert ? 'const made = spawnSync("node", ["kit/convert.mjs"], { encoding: "utf8" });\nprocess.stdout.write(made.stdout + made.stderr.split("\\n").slice(0, 12).join("\\n"));\nif (made.status) process.exit(1);' : ""}
const r = spawnSync("node", ["kit/check0.mjs"], { encoding: "utf8" });
appendFileSync(${JSON.stringify(log)}, "#CHECK\\n" + r.stdout);
process.stdout.write(r.stdout + r.stderr); process.exit(r.status ?? 1);
`;
  if (v.convert) next["kit/convert.mjs"] = v.convert;
  if (v.layers) {
    const kit = Object.entries({ ...files, ...next }).filter(([, t]) => t !== null);
    const asked = Object.fromEntries(kit) as Record<string, string>;
    for (const x of ["seams.mjs", "cast.mjs", "plots.mjs", "grown.mjs", "held.mjs"])
      asked[`kit/${x}`] = readFileSync(
        join(
          process.env.MUTATIONS_DIR!,
          existsSync(join(process.env.MUTATIONS_DIR!, x)) ? x : `../../formalize3/writer/${x}`,
        ),
        "utf8",
      );
    // a block alone: compiled by the version under test
    asked["kit/scene.mjs"] =
      `// Checks one scene alone: scene.mjs <id>, in the folder of contracts.json.
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
const r = spawnSync("node", ["--no-warnings", ${JSON.stringify(join(process.env.MUTATIONS_DIR!, "alone.ts"))}, process.argv[2], ${JSON.stringify(join(process.env.FORMALIZE3_DIR!, "check-model.sh"))}], { encoding: "utf8" });
appendFileSync(${JSON.stringify(join(out, "scenes.txt"))}, "#SCENE " + process.argv[2] + "\\n" + r.stdout);
process.stdout.write(r.stdout + r.stderr); process.exit(r.status ?? 1);
`;
    const work = join(out, "work");
    const t = Date.now();
    spent = await layered(work, asked, {
      way: v.layers,
      say: v.prompt,
      model: String(call.agent.model),
      effort: String(call.agent.effort),
    });
    sec = Math.round((Date.now() - t) / 1000);
    await call.files.write("/model.json", [
      enc.encode(readFileSync(join(work, "model.json"), "utf8")),
    ]);
    yield { type: "result", outputs: { event: "modelled" } } as never;
    return;
  }
  const mine = overlay(call.files, next);
  const prompt = v.prompt ? v.prompt(call.prompt) : call.prompt;
  if (v.prompt && prompt === call.prompt)
    throw new Error(`the mutation ${name} changed nothing in the prompt`);
  writeFileSync(join(out, "prompt.txt"), prompt);
  // the engine resolved the tier to a model before this call
  const tiers = cli.tiers as Record<string, string | { model: string }> | undefined;
  const asked = v.agent?.tier ? tiers?.[v.agent.tier] : undefined;
  if (v.agent?.tier && !asked) throw new Error(`no model for the tier ${v.agent.tier}`);
  const model = typeof asked === "string" ? asked : asked?.model;
  const agent = {
    ...call.agent,
    session: undefined,
    ...(v.agent?.effort ? { effort: v.agent.effort } : {}),
    ...(model ? { model } : {}),
  };
  writeFileSync(
    join(out, "agent.json"),
    JSON.stringify({ model: agent.model, effort: agent.effort }),
  );
  const t = Date.now();
  try {
    for await (const e of cli.run(
      { ...call, prompt, agent, files: mine } as AgentCall,
      options as never,
    ))
      yield e;
  } finally {
    sec = Math.round((Date.now() - t) / 1000);
  }
}
const keep = async (call: AgentCall) => {
  // the owner's defaults stand
  const m = await read(call, "/model.json");
  await call.files.write("/model.json", [enc.encode(m)]);
  return { outputs: { event: "answered" } };
};
const stop = async () => {
  done = true;
  throw new Error("screened: no fix round");
};
const s = scriptedAdapter({ standIns: { Answer: keep, Fix: stop } as never });
const writer = {
  ...s,
  tiers: cli.tiers,
  run: (call: AgentCall, o: never) =>
    call.source.state === "Model" ? model(call, o) : s.run(call, o),
};
const end = await formalize({
  source,
  target,
  trial: false,
  review: false,
  writer: writer as never,
  answer: async () => "",
}).catch((e: Error) => ({ end: `error: ${e.message.slice(0, 200)}` }));
const text = (p: string) =>
  existsSync(join(target, p)) ? readFileSync(join(target, p), "utf8") : "";
const found = JSON.parse(text("logs/findings.json") || "[]") as { to: string; rule?: string }[];
const list = Array.isArray(found)
  ? found
  : ((found as { findings: { to: string }[] }).findings ?? []);
const checks = existsSync(log) ? readFileSync(log, "utf8").split("#CHECK\n").slice(1) : [];
const count = (t: string) => t.split("\n").filter((l) => l.startsWith("[")).length;
// what the engine recorded of the writer's call
const records = readdirSync(join(target, ".formalize/runs"), { recursive: true, encoding: "utf8" })
  .filter((p) => p.endsWith(".jsonl") && !p.includes(".git/"))
  .flatMap((p) => readFileSync(join(target, ".formalize/runs", p), "utf8").split("\n"))
  .filter((l) => l.includes('"type":"agent"'))
  .map((l) => JSON.parse(l))
  .filter((r) => r.state === "Model");
const used: Record<string, number> = spent
  ? {
      costUsd: spent.cost,
      outputTokens: spent.out,
      cacheReadTokens: spent.read,
      cacheWriteTokens: spent.written,
    }
  : (records.at(-1)?.usage ?? {});
const summary = text("logs/check/summary.txt");
const m = JSON.parse(text("model.json") || "{}");
const row = {
  variant: name,
  scenario,
  end: done ? "findings" : end.end,
  cost: Math.round((used.costUsd ?? 0) * 1000) / 1000,
  sec,
  out: used.outputTokens,
  read: used.cacheReadTokens,
  written: used.cacheWriteTokens,
  checks: checks.length,
  first: checks.length ? count(checks[0]) : null,
  writer: list.filter((f) => f.to === "writer").length,
  compiler: list.filter((f) => f.to === "compiler").length,
  pass: (summary.match(/^PASS /gm) ?? []).length,
  notPass: (summary.match(/^(FAIL|NOT ENDED|WRONG END|ERROR)\b/gm) ?? []).length,
  steps: (m.processes ?? []).reduce((n: number, p: { steps: unknown[] }) => n + p.steps.length, 0),
  bytes: JSON.stringify(m).length,
};
writeFileSync(join(out, "row.json"), JSON.stringify(row));
appendFileSync(join(process.env.SCREEN_LOG ?? out, "rows.jsonl"), `${JSON.stringify(row)}\n`);
console.log(JSON.stringify(row));
