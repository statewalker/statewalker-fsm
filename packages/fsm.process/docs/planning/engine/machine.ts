// machine.ts <frame|plan> <run folder>: carries out one request as a state machine, the engine as it is.
//   frame  the fixed chart of ./frame, the same for every request
//   plan   a plan is written for this request (planner.md), checked (plan.ts) and run; a new one when it fails
// Started again on the same folder it goes on where it was. It talks to its host through files in the folder:
//   request.md → …; question.json ⇄ answer.json; change.json → …; end.json when it is over.
// `machine.ts look <run folder>` prints what somebody sees who looks at the run.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type AgentAdapter, createAgents } from "../../../src/agents/index.ts";
import { buildLibrary, singleUserPolicy } from "../../../src/index.ts";
import {
  CLAUDE_TIERS,
  cliAdapter,
  createNodeHost,
  type HostedRun,
  nodeBundler,
  readLibrary,
} from "../../../src/node/index.ts";
import { type Plan, planLibrary, planProblems } from "./plan.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
const [kind, dir] = process.argv.slice(2);
const HERE = process.env.PLANNING_ENGINE!;
const WORK = process.env.PLANNING_WORK ?? join(dir, "work");
const TIER = (process.env.PLANNING_TIER ?? "normal") as keyof typeof CLAUDE_TIERS;
const MODEL = CLAUDE_TIERS[TIER];
const file = (name: string) => join(dir, name);
const json = (name: string): Json =>
  existsSync(file(name)) ? JSON.parse(readFileSync(file(name), "utf8")) : undefined;
const save = (name: string, value: Json) => {
  writeFileSync(file(`${name}.tmp`), JSON.stringify(value, null, 1));
  renameSync(file(`${name}.tmp`), file(name));
};
const actor = { kind: "person" as const, id: "user" };

/** What the machine keeps beside the engine's runs. */
type State = {
  runs: string[];
  plans: number;
  replans: number;
  request: string;
  plan?: Plan;
  notes: string;
};
const state: State = json("machine.json") ?? {
  runs: [],
  plans: 0,
  replans: 0,
  request: readFileSync(file("request.md"), "utf8").trim(),
  notes: "",
};
const keep = () => save("machine.json", state);

/** The adapter of a step's check: a shell command in the user's folder. */
const command: AgentAdapter = {
  async *run(call, { signal }) {
    const r = await sh(String(call.agent.command), signal);
    yield { type: "result", outputs: { code: r.code, said: r.said } };
  },
};
function sh(line: string, signal?: AbortSignal) {
  return new Promise<{ code: number; said: string }>((done) => {
    const p = spawn(
      process.env.PLANNING_SHELL ?? "bash",
      process.env.PLANNING_SHELL ? [line] : ["-c", line],
      {
        cwd: WORK,
        timeout: 120_000,
        ...(signal ? { signal } : {}),
      },
    );
    let said = "";
    for (const s of [p.stdout, p.stderr]) s.on("data", (b) => (said += b));
    p.on("error", (e) => done({ code: 1, said: e.message }));
    p.on("close", (code) => done({ code: code ?? 1, said: said.slice(-1500) }));
  });
}

mkdirSync(file("control"), { recursive: true });
const host = await createNodeHost({
  home: file("home"),
  actor,
  policy: singleUserPolicy(actor),
  lease: { ttl: 4000 },
  agents: () =>
    createAgents({
      adapters: {
        agent: cliAdapter({
          preset: "claude",
          tmpDir: file("control"),
          sessionsDir: file("control/sessions"),
        }),
        command,
      },
      default: "agent",
      tiers: { small: MODEL, normal: MODEL, big: MODEL },
    }),
});

if (kind === "look") {
  console.log(await look());
  process.exit(0);
}

async function publish(library: Record<string, string>) {
  const built = await buildLibrary(library, { bundler: nodeBundler() });
  if (!built.valid)
    return built.issues
      .filter((i) => i.severity !== "warning")
      .map((i) => `${i.rule}: ${i.message}`);
  await host.publish(built.bundles);
  return [];
}

/** One call that writes a plan, and mends it as long as the checks find something. */
async function writePlan(why: string): Promise<Plan> {
  const session = randomUUID();
  const schema = readFileSync(join(HERE, "plan.schema.json"), "utf8");
  let prompt = `${readFileSync(join(HERE, "planner.md"), "utf8")}\n<request>\n${state.request}\n</request>\n${why}`;
  for (let i = 0; i < 4; i++) {
    const tools = "Read,Bash,Glob,Grep";
    // biome-ignore format: one flag and its value a line reads no better
    const args = ["-p", "--model", MODEL, "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--tools", tools, "--allowedTools", tools, "--permission-mode", "dontAsk", "--json-schema", schema, ...(i ? ["--resume", session] : ["--session-id", session])];
    const said = await new Promise<string>((done) => {
      const p = spawn("claude", args, { env: { ...process.env, EV_LABEL: "planner" } });
      let out = "";
      p.stdout.on("data", (b) => (out += b));
      p.on("close", () => done(out));
      p.stdin.end(prompt);
    });
    const last = said
      .split("\n")
      .filter((l) => l.includes('"type":"result"'))
      .at(-1);
    const plan = last && (JSON.parse(last).structured_output as Plan | undefined);
    const problems = plan ? planProblems(plan) : ["there was no plan in your answer"];
    if (plan && !problems.length) problems.push(...(await publish(planLibrary(plan))));
    state.plans++;
    save(`plan-${state.plans}.json`, { plan, problems });
    if (plan && !problems.length) return plan;
    prompt = `The plan cannot be run:\n${problems.map((p) => `- ${p}`).join("\n")}\nGive the whole plan again, put right.`;
  }
  throw new Error("no plan that can run");
}

/** The notes the steps of a run left, for a plan that follows it. */
async function notesOf(run: string) {
  const root = (await host.history.restore(run)).instances.find(
    (i: Json) => i.id === "root",
  ) as Json;
  const v = root?.variables ?? {};
  const out = Object.keys(v)
    .filter((k) => k.startsWith("notes_") && v[k])
    .map((k) => `- ${k.slice(6)}: ${v[k]}`);
  return [...out, ...(v.answers ?? []).map((a: string) => `- the user answered: ${a}`)].join("\n");
}
const variables = async (run: string): Promise<Json> =>
  ((await host.history.restore(run)).instances.find((i: Json) => i.id === "root") as Json)
    ?.variables ?? {};

/** Lets a run go on until it ends, answering and changing as the user does. */
async function drive(run: HostedRun): Promise<{ event: string; change?: string }> {
  let change: string | undefined;
  let broke = 0;
  host.engine.bus.on("step", (s: Json) => {
    if (s.event === "failed") broke++;
  });
  let over: string | undefined;
  run.handle.finished.then((e: Json) => {
    over = String(e.event ?? e.status);
  });
  while (over === undefined) {
    if (broke > 6) {
      await run.handle.terminate({ actor });
      return { event: "broken" };
    }
    const wish = json("change.json");
    if (wish) {
      change = wish.text as string;
      state.request += `\n\nLater the user said:\n${change}`;
      keep();
      rmSync(file("change.json"));
      if (kind === "frame") {
        await run.handle.control.edit(
          "root",
          { variables: { set: { request: state.request, checks: 0 } } },
          { actor },
        );
      }
      await run.handle.control.force("changed", {
        actor,
        facts: { reason: `The user changed the request: ${change}` },
      });
    }
    const open = run.openRequests()[0];
    if (open && !existsSync(file("question.json")) && !existsSync(file("answer.json")))
      save("question.json", { text: open.request.message });
    const answer = json("answer.json");
    if (open && answer) {
      await run.answer(open.surface, { action: "accept", value: { answer: answer.text } } as Json);
      rmSync(file("answer.json"));
      rmSync(file("question.json"), { force: true });
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  return { event: over, ...(change ? { change } : {}) };
}

const current = state.runs.at(-1);
/** A killed host's lease runs out first. */
async function reopen(id: string) {
  for (let i = 0; ; i++)
    try {
      return await host.open(id);
    } catch (e) {
      if (i > 40) throw e;
      await new Promise((r) => setTimeout(r, 300));
    }
}
const begin = async (process: string) => {
  const id = `r${state.runs.length + 1}`;
  state.runs.push(id);
  keep();
  return host.start(process, { runId: id, parameters: { request: state.request } });
};
/** Whether a run was begun before its first record was written. */
const started = (id: string) => existsSync(join(file("home"), "runs", id));

let event: string;
if (kind === "frame") {
  if (!current || !started(current)) {
    const problems = await publish(await readLibrary(join(HERE, "frame")));
    if (problems.length) throw new Error(problems.join("\n"));
    if (current) state.runs.pop();
  }
  const run = current && started(current) ? await reopen(current) : await begin("Frame");
  event = (await drive(run)).event;
} else {
  let run = current && started(current) ? await reopen(current) : undefined;
  let why = "";
  for (;;) {
    if (!run) {
      state.plan = await writePlan(why || state.notes);
      run = await begin("Plan");
    }
    const end = await drive(run);
    event = end.event;
    if (end.change === undefined && event !== "replan" && event !== "wrong") break;
    if (end.change === undefined && ++state.replans > 2) break;
    const v = await variables(run.id);
    const last = await stepsOf(run.id);
    why = `\nThere was a plan before; ${end.change === undefined ? `it did not work out (${last.at(-1)})` : "then the user changed the request (see its end)"}. Plan what is still to do from here; what is done and still right stays.\n\n<earlier-plan>\n${JSON.stringify(state.plan)}\n</earlier-plan>\n<steps-taken>\n${last.join("\n")}\n</steps-taken>\n<notes>\n${await notesOf(run.id)}\n</notes>\n`;
    if (v.answer) why += `<answer-so-far>\n${v.answer}\n</answer-so-far>\n`;
    state.notes = why;
    keep();
    run = undefined;
  }
}
const v = await variables(state.runs.at(-1)!);
save("end.json", {
  event,
  answer: v.answer ?? v.found ?? "",
  replans: state.replans,
  plans: state.plans,
});
await host.close();
process.exit(0);

/** The steps a run took, one line each. */
async function stepsOf(run: string): Promise<string[]> {
  const out: string[] = [];
  for await (const e of host.history.entries(run, "root") as AsyncIterable<Json>)
    if (e.type === "step")
      out.push(
        `${e.from?.at?.(-1) ?? e.from ?? "start"} --${e.event || "begin"}--> ${e.to?.at?.(-1) ?? e.to ?? "end"}${e.facts?.reason ? `: ${String(e.facts.reason).slice(0, 400)}` : ""}`,
      );
  return out;
}

/** What somebody sees who looks at the run: the chart's words, where it is, the steps, the data. */
async function look(): Promise<string> {
  const run = state.runs.at(-1);
  if (!run) return "A plan is being written.";
  const s = (await host.history.restore(run)) as Json;
  const root = s.instances.find((i: Json) => i.id === "root");
  const chart = JSON.parse(
    readFileSync(
      join(file("home"), "bundles", root.hash ?? root.process?.hash, "process.fsm.json"),
      "utf8",
    ),
  );
  const lines = [`# ${chart.description}`, "", "## Steps of the process", ""];
  for (const x of chart.states)
    lines.push(`- ${x.key}: ${x.description}${x.outcome ? ` (done when: ${x.outcome})` : ""}`);
  lines.push(
    "",
    `## Now in: ${root.machine?.path?.join(" > ") || "ended"}`,
    "",
    "## Steps taken",
    "",
  );
  lines.push(...(await stepsOf(run)).map((l) => `- ${l}`), "", "## Data", "");
  for (const [k, val] of Object.entries(root.variables ?? {}))
    lines.push(`- ${k}: ${typeof val === "string" ? val : JSON.stringify(val)}`);
  for (const i of s.instances)
    if (i.id !== "root") lines.push(`- part ${i.id}: ${i.status} ${i.variables?.goal ?? ""}`);
  return lines.join("\n");
}
