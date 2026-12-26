// node tools/harness.mjs <fsmCli>: validate this part alone, its placeholders as stubs, and check it against its
// contract. Writes logs/validate.txt (the validator's output on <Part>Alone: a Seed leaf setting the part's inputs from
// start parameters, the part, its exits out of the run) and logs/contract.txt (partProblems), and prints both.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { partProblems, replacePlaceholders, stubPrompts, list } from "./f1.ts";
const cli = process.argv[2];
if (!cli) { console.error("usage: node tools/harness.mjs <fsmCli>"); process.exit(2); }
const read = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const ctx = read("context.json", {}), frag = read("phase.json", {}), subparts = read("subparts.json", { parts: [] });
const contract = ctx.part ?? {}; const params = {};
for (const x of ctx.parameters ?? []) params[x.name] = { ...(x.schema ?? {}), description: x.description ?? x.name, ...(x.default !== undefined ? { default: x.default } : {}) };
Object.assign(params, frag.parameters ?? {});
const problems = partProblems(frag, contract, subparts, { depth: ctx.depth ?? 1, maxDepth: ctx.maxDepth ?? 3, params: Object.keys(params) });
fs.mkdirSync("logs", { recursive: true });
fs.writeFileSync("logs/contract.txt", problems.length ? problems.join("\n") + "\n" : "contract: ok\n");
let log = "";
if (frag.state) {
  const state = replacePlaceholders(frag.state, subparts);
  const name = `${contract.id ?? state.key}Alone`;
  const schemaOf = (n) => (ctx.variables ?? []).find((v) => v.name === n)?.schema;
  const inputs = list(contract.inputs).filter((n) => !(n in params));
  for (const n of inputs) params["in_" + n] = { ...(schemaOf(n) ?? {}), description: n + ", as the part is given it" };
  const seed = { key: "Seed", description: "Set the part's inputs from the start parameters.", outcome: "Every input holds its start parameter.",
    ...(inputs.length ? { outputs: { variables: inputs.map((n) => ({ name: n, ...(schemaOf(n) ? { schema: schemaOf(n) } : {}) })) } } : {}),
    events: [{ event: "seeded", when: "true", description: "The decision read the start parameters.", ...(inputs.length ? { set: Object.fromEntries(inputs.map((n) => [n, "params.in_" + n])) } : {}) }] };
  const exits = [...new Set((state.transitions ?? []).filter((t) => t[2] === "" && t[0] !== "").map((t) => t[1]))];
  const root = { key: name, description: ctx.root?.description ?? "The part alone.", outcome: ctx.root?.outcome ?? "The part ended.", roles: [...new Set([...(ctx.roles ?? []), ...(state.roles ?? [])])],
    ...(ctx.constants || frag.constants ? { constants: { ...(ctx.constants ?? {}), ...(frag.constants ?? {}) } } : {}),
    transitions: [["", "*", "Seed"], ["Seed", "seeded", state.key], ...exits.map((e) => [state.key, e, ""])], states: [seed, state] };
  const out = ".scratch/harness/processes"; fs.rmSync(".scratch/harness", { recursive: true, force: true });
  fs.mkdirSync(path.join(out, name, "prompts"), { recursive: true });
  fs.writeFileSync(path.join(out, name, "process.fsm.json"), JSON.stringify(root, null, 2) + "\n");
  fs.writeFileSync(path.join(out, name, "process.json"), JSON.stringify({ name, version: 1, description: root.description, parameters: { type: "object", properties: params } }, null, 2) + "\n");
  if (fs.existsSync("prompts")) fs.cpSync("prompts", path.join(out, name, "prompts"), { recursive: true });
  for (const [p, t] of Object.entries(stubPrompts(subparts))) if (!fs.existsSync(path.join(out, name, p))) fs.writeFileSync(path.join(out, name, p), t);
  if (fs.existsSync("children")) for (const c of fs.readdirSync("children")) fs.cpSync(path.join("children", c), path.join(out, c), { recursive: true });
  try { log = execFileSync("node", [cli, "validate", out], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { log = String(e.stdout ?? "") + String(e.stderr ?? ""); }
} else log = "error: phase.json has no state\n";
fs.writeFileSync("logs/validate.txt", log);
process.stdout.write(log + (problems.length ? problems.join("\n") + "\n" : "contract: ok\n"));
