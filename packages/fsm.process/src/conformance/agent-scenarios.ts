// Agent scenarios: processes with agent states run with scripted stand-ins in place of agents. They
// check the agent-adapter port as the engine drives it: the prompt, the declared outputs, the
// failures, the recording and replay, the tool set and engine tools, the binding, the progress and
// answerer agents.
import {
  type AgentAdapter,
  type AgentCall,
  type AgentEvent,
  type AgentsOptions,
  type AgentTool,
  answerer,
  createAgents,
  PROGRESS_KEY,
  type StandIn,
  scriptedAdapter,
} from "../agents/index.ts";
import {
  type AccessPolicy,
  type Actor,
  dataFolder,
  EngineConfigError,
  type EngineEvents,
  jobStore,
  utf8Text,
} from "../core/index.ts";
import type { AgentEntry, HistoryEntry } from "../history/index.ts";
import type { StateViews } from "../hitl/index.ts";
import { readEntries, type Setup, setup, user } from "./engine-scenarios.ts";
import { expenseLibrary } from "./hitl-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { check, json } from "./util.ts";

const everyone: AccessPolicy = { can: () => true, hasRole: () => false };
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * Paper: Draft (an agent state) writes draft.md and names a title; Review (an agent state) gives a
 * verdict: `ok` ends the run, anything else sends the paper back to Draft with its reason.
 */
export function paperLibrary(options: { optionalDraft?: boolean } = {}): Record<string, string> {
  const optional = options.optionalDraft ? { required: false } : {};
  return {
    "Paper/process.json": file({ name: "Paper", version: 1, description: "Draft and review." }),
    "Paper/process.fsm.json": file({
      key: "Paper",
      description: "Write a short paper.",
      outcome: "A reviewed paper.",
      agent: { model: "fast" },
      transitions: [
        ["", "*", "Draft"],
        ["Draft", "drafted", "Review"],
        ["Draft", "failed", "Failed"],
        ["Review", "approved", ""],
        ["Review", "rework", "Draft"],
        ["Review", "failed", "Failed"],
        ["Failed", "done", ""],
      ],
      states: [
        {
          key: "Draft",
          description: "Write the draft.",
          outcome: "draft.md holds the draft.",
          agent: { tools: ["ask", "read_data", "web_search"] },
          inputs: { variables: [{ name: "topic", required: true, description: "The topic." }] },
          outputs: {
            files: [{ path: "draft.md", description: "The draft.", ...optional }],
            variables: [{ name: "title", description: "The title.", ...optional }],
          },
          events: { drafted: "The draft is there." },
        },
        {
          key: "Review",
          description: "Review the draft.",
          outcome: "A verdict.",
          inputs: { files: [{ path: "draft.md", required: true }] },
          outputs: { variables: [{ name: "verdict", description: "ok, or what to fix." }] },
          events: { approved: "It is fine.", rework: "It needs work." },
        },
        { key: "Failed", description: "Give up.", outcome: "Given up.", events: { done: "Done." } },
      ],
    }),
    "Paper/prompts/_system.md": "You are one worker of a process.\n",
    "Paper/prompts/Draft.md": "Write a short draft on the topic.\n",
    "Paper/prompts/Review.md": "Review the draft.\n",
    "Paper/triggers/paper.ts": [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `export const Draft = observe({ watch: ["file:/draft.md"] }, (d) =>`,
      `  d.get("file:/draft.md") !== undefined ? "drafted" : undefined,`,
      `);`,
      `export const Review = observe({ watch: ["var:verdict"] }, (d) => {`,
      `  const verdict = d.get("var:verdict");`,
      `  if (verdict === undefined) return undefined;`,
      `  if (verdict === "ok") return "approved";`,
      `  return { event: "rework", facts: { reason: verdict } };`,
      `});`,
      `export const Failed = observe({ watch: [] }, () => "done");`,
      ``,
    ].join("\n"),
  };
}

const encoder = new TextEncoder();
const write = (call: AgentCall, path: string, text: string) =>
  call.files.write(path, [encoder.encode(text)]);

/** Stand-ins that write a draft and approve it. */
const happy: Record<string, StandIn> = {
  async Draft(call) {
    await write(call, "/draft.md", "# Tides\n");
    return { outputs: { title: "Tides" } };
  },
  Review: () => ({ outputs: { verdict: "ok" } }),
};

async function start(
  host: ScenarioHost,
  agents: AgentsOptions | undefined,
  options: { binding?: EngineEvents["instance.started"]["agents"]; optionalDraft?: boolean } = {},
) {
  const library = paperLibrary({ optionalDraft: options.optionalDraft });
  const s = await setup(host, library, agents ? { agents: createAgents(agents) } : {});
  const run = await s.engine.start({
    process: s.hashes.get("Paper") as string,
    actor: user,
    runId: "r1",
    parameters: { topic: "tides" },
    ...(options.binding ? { agents: options.binding } : {}),
  });
  return { s, run };
}

/** The text of a file of the root instance's data, or undefined. */
async function readText(s: Setup, path: string): Promise<string | undefined> {
  const full = `${dataFolder("r1", "root")}/${path}`;
  if (!(await s.runStore.files.exists(full))) return undefined;
  return utf8Text(s.runStore.files.read(full));
}

async function agentEntries(s: Setup): Promise<AgentEntry[]> {
  const out: AgentEntry[] = [];
  for await (const e of s.history.entries("r1", "root")) if (e.type === "agent") out.push(e);
  return out;
}

async function failedSteps(s: Setup) {
  return (await readEntries(s.history, "r1")).filter(
    (e) => e.type === "step" && e.event === "failed",
  );
}

/** Waits (up to 4 s) until `condition` holds: workerd's zero timers are no measure of time. */
async function eventually(condition: () => boolean, what: string) {
  for (let i = 0; i < 400 && !condition(); i++) await new Promise((r) => setTimeout(r, 10));
  check(condition(), `timed out waiting for ${what}`);
}

export const agentScenarios: Scenario[] = [
  {
    name: "agents: without an adapter, an agent state fails at its start with a reason",
    replay: true,
    async run(host) {
      const { s, run } = await start(host, undefined);
      const end = await run.finished;
      check(end.status === "completed" && end.event === "done", `ends by Failed: ${json(end)}`);
      const failed = await failedSteps(s);
      check(
        json(failed.map((e) => e.facts)) ===
          json([
            {
              check: "agent",
              message: "Draft is an agent state, and the engine has no agent adapter",
            },
          ]),
        `the failed check names the reason: ${json(failed)}`,
      );
    },
  },
  {
    name: "agents: scripted stand-ins run a process; the call is recorded and the files committed",
    replay: true,
    async run(host) {
      const calls: AgentCall[] = [];
      const adapter = scriptedAdapter({ standIns: happy });
      const recording: AgentAdapter = {
        run(call, options) {
          calls.push(call);
          return adapter.run(call, options);
        },
      };
      const { s, run } = await start(host, {
        adapters: { scripted: recording },
        models: { fast: "model-1" },
      });
      const end = await run.finished;
      check(end.event === "approved", `the run ends approved: ${json(end)}`);
      const draft = calls[0];
      check(draft.system === "You are one worker of a process.\n", "the system prompt is passed");
      check(draft.agent.model === "model-1", `the model alias resolves: ${json(draft.agent)}`);
      check(
        json(draft.outputs) ===
          json({
            type: "object",
            properties: { title: { description: "The title." } },
            required: ["title"],
            additionalProperties: false,
          }),
        `the outputs are a JSON Schema: ${json(draft.outputs)}`,
      );
      check(
        json(draft.source) ===
          json({
            run: "r1",
            instance: "root",
            process: "Paper",
            hash: s.hashes.get("Paper"),
            state: "Draft",
            visit: 1,
            call: 1,
          }),
        `the call names its source: ${json(draft.source)}`,
      );
      const entries = await agentEntries(s);
      check(entries.length === 2, `two calls are recorded: ${json(entries)}`);
      const [d] = entries;
      check(
        d.adapter === "scripted" &&
          d.model === "model-1" &&
          json(d.outputs) === json({ title: "Tides" }),
        `the call records its adapter, model and outputs: ${json(d)}`,
      );
      for (const part of [
        "# Paper › Draft",
        "Write the draft.",
        "Expected outcome: draft.md holds the draft.",
        '- variable `topic` = "tides" — The topic.',
        "- `draft.md` — The draft.",
        "Write a short draft on the topic.",
      ]) {
        check(d.prompt.includes(part), `the prompt has "${part}":\n${d.prompt}`);
      }
      const all = await readEntries(s.history, "r1");
      check(
        all.some((e) => e.type === "write" && e.path === "draft.md" && e.content === "# Tides\n"),
        "the draft the agent wrote is a write entry",
      );
      const state = await s.history.restore("r1");
      check(
        (await state.read("root", "draft.md")) === "# Tides\n",
        "the draft is in the run repository",
      );
    },
  },
  {
    name: "agents: only declared outputs are kept; other variables and file changes are not",
    replay: true,
    async run(host) {
      const { s, run } = await start(host, {
        adapters: {
          scripted: scriptedAdapter({
            standIns: {
              ...happy,
              async Draft(call) {
                await write(call, "/draft.md", "# Tides\n");
                await write(call, "/scratch.txt", "notes");
                return { outputs: { title: "Tides", secret: 42 } };
              },
            },
          }),
        },
      });
      await run.finished;
      const state = await s.history.restore("r1");
      const root = state.instances[0];
      check(root.variables.title === "Tides", `the title is kept: ${json(root.variables)}`);
      check(!("secret" in root.variables), `an undeclared output is not: ${json(root.variables)}`);
      check(
        (await state.read("root", "scratch.txt")) === undefined,
        "an undeclared file is not kept",
      );
      const store = s.runStore.files;
      check(
        !(await store.exists("/runs/r1/instances/root/data/scratch.txt")),
        "the undeclared file is undone in the run store",
      );
    },
  },
  {
    name: "agents: an adapter error or a missing output is a failed step check, with no retry",
    replay: true,
    async run(host) {
      for (const [standIn, expected] of [
        [
          () => {
            throw new Error("boom");
          },
          "the agent failed: boom",
        ],
        [async () => ({ outputs: {} }), "the agent left outputs missing: title, draft.md"],
        [
          // A stream without a result.
          async function* () {
            yield { type: "text", text: "thinking" } as AgentEvent;
          },
          "the agent returned no result",
        ],
      ] as Array<[StandIn, string]>) {
        const { s, run } = await start(host, {
          adapters: { scripted: scriptedAdapter({ standIns: { ...happy, Draft: standIn } }) },
        });
        await run.finished;
        const failed = await failedSteps(s);
        check(
          json(failed.map((e) => e.facts)) === json([{ check: "agent", message: expected }]),
          `the failed check says "${expected}": ${json(failed)}`,
        );
        const entries = await agentEntries(s);
        check(
          entries.length === 1 && entries[0].error === expected && !entries[0].outputs,
          `one call is recorded, with its error: ${json(entries)}`,
        );
      }
    },
  },
  {
    name: "agents: a call that produces none of its optional outputs is a failed step check",
    replay: true,
    async run(host) {
      // statewalker-fsm#317: every output of Draft is optional; a call that writes nothing used to
      // leave the state waiting forever for its trigger.
      const expected =
        "the agent produced none of its declared outputs (all optional): title, draft.md";
      const { s, run } = await start(
        host,
        {
          adapters: {
            scripted: scriptedAdapter({
              standIns: { ...happy, Draft: async () => ({ outputs: {}, summary: "gave up" }) },
            }),
          },
        },
        { optionalDraft: true },
      );
      const end = await run.finished;
      check(end.event === "done", `the run ends by Failed: ${json(end)}`);
      const failed = await failedSteps(s);
      check(
        json(failed.map((e) => e.facts)) === json([{ check: "agent", message: expected }]),
        `the failed check says "${expected}": ${json(failed)}`,
      );
      const entries = await agentEntries(s);
      check(
        entries.length === 1 && entries[0].error === expected,
        `one call is recorded, with its error: ${json(entries)}`,
      );
    },
  },
  {
    name: "agents: a call that produces one of its optional outputs succeeds",
    replay: true,
    async run(host) {
      const { run } = await start(
        host,
        {
          adapters: {
            scripted: scriptedAdapter({
              standIns: {
                ...happy,
                async Draft(call) {
                  await write(call, "/draft.md", "# Tides\n");
                  return { outputs: {} };
                },
              },
            }),
          },
        },
        { optionalDraft: true },
      );
      const end = await run.finished;
      check(end.event === "approved", `the run ends approved: ${json(end)}`);
    },
  },
  {
    name: "agents: how the previous visit ended goes into the next prompt",
    replay: true,
    async run(host) {
      const reasons: Array<[number, string | undefined, string | undefined]> = [];
      const { s, run } = await start(host, {
        adapters: {
          scripted: scriptedAdapter({
            standIns: {
              async Draft(call) {
                reasons.push([call.source.visit, call.previousReason, call.enteredReason]);
                await write(call, "/draft.md", `# Tides ${call.source.visit}\n`);
                return { outputs: { title: `Tides ${call.source.visit}` } };
              },
              // A function of its call (the replay mode calls it again in copies of the run).
              Review: (call) => ({
                outputs: { verdict: call.source.visit === 1 ? "too short" : "ok" },
              }),
            },
          }),
        },
      });
      await run.finished;
      const drafts = (await agentEntries(s)).filter((e) => e.state === "Draft");
      check(drafts.length === 2, `Draft is called twice: ${json(drafts)}`);
      check(!drafts[0].prompt.includes("previous visit"), "the first prompt has no previous visit");
      check(
        drafts[1].prompt.includes("## How the previous visit ended\n\ntoo short\n") &&
          !drafts[1].prompt.includes("rejected"),
        `the second prompt says why:\n${drafts[1].prompt}`,
      );
      // The call carries the reason the prompt shows, as a field (#417).
      check(
        json(reasons.filter(([v]) => v === 1)[0]) === json([1, null, null]) &&
          reasons.filter(([v]) => v === 2).every(([, p, e]) => p === "too short" && !e),
        `the calls carry previousReason exactly when the prompt shows it: ${json(reasons)}`,
      );
    },
  },
  {
    name: "agents: a state entered for the first time by a step with a reason gets it (#342)",
    replay: true,
    async run(host) {
      const library: Record<string, string> = {
        "Spec/process.json": file({ name: "Spec", version: 1, description: "Find or ask a spec." }),
        "Spec/process.fsm.json": file({
          key: "Spec",
          description: "Get the spec.",
          outcome: "spec.md holds the spec.",
          transitions: [
            ["", "*", "Find"],
            ["Find", "notFound", "Ask"],
            ["Ask", "asked", ""],
          ],
          states: [
            { key: "Find", description: "Look for it.", events: { notFound: "No spec." } },
            {
              key: "Ask",
              description: "Ask for it.",
              outputs: {
                files: [{ path: "spec.md", description: "The spec." }],
                // Written by the state's handler, from its ctx: the agent leaves it alone.
                variables: [
                  { name: "why", required: false, description: "Why the state was entered." },
                ],
              },
              events: { asked: "The spec is there." },
            },
          ],
        }),
        "Spec/prompts/Ask.md": "Ask for the spec.\n",
        "Spec/handlers/actions/ask.ts": [
          `export function Ask(ctx: any) {`,
          `  ctx.variables.why = ctx.enteredReason ?? null;`,
          `}`,
          ``,
        ].join("\n"),
        "Spec/triggers/spec.ts": [
          `import { observe } from "@statewalker/fsm.process/triggers";`,
          `export const Find = observe({ watch: [] }, () => ({ event: "notFound", facts: { reason: "no spec under docs/" } }));`,
          `export const Ask = observe({ watch: ["file:/spec.md"], }, (d) =>`,
          `  d.get("file:/spec.md") !== undefined ? "asked" : undefined,`,
          `);`,
          ``,
        ].join("\n"),
      };
      const entered: Array<string | undefined> = [];
      const agents = createAgents({
        adapters: {
          scripted: scriptedAdapter({
            standIns: {
              async Ask(call) {
                entered.push(call.enteredReason, call.previousReason);
                await write(call, "/spec.md", "# Spec\n");
                return { outputs: {} };
              },
            },
          }),
        },
      });
      const s = await setup(host, library, { agents });
      const run = await s.engine.start({
        process: s.hashes.get("Spec") as string,
        actor: user,
        runId: "r1",
      });
      const end = await run.finished;
      check(end.event === "asked", `the run ends asked: ${json(end)}`);
      const [ask] = (await agentEntries(s)).filter((e) => e.state === "Ask");
      check(
        ask?.prompt.includes("## Why the process came here\n\nno spec under docs/\n") &&
          !ask.prompt.includes("previous visit"),
        `the first visit's prompt says why it came here:\n${ask?.prompt}`,
      );
      check(
        entered.length >= 2 && entered[0] === "no spec under docs/" && entered[1] === undefined,
        `the call carries enteredReason, and no previousReason (#417): ${json(entered)}`,
      );
      const why = (await readEntries(s.history, "r1")).flatMap((e) => {
        const set = (e as { variables?: { set?: Record<string, unknown> } }).variables?.set;
        return set && "why" in set ? [set.why] : [];
      });
      check(
        json(why) === json(["no spec under docs/"]),
        `the handler's ctx.enteredReason is the reason: ${json(why)}`,
      );
    },
  },
  {
    name: "agents: each call gets its tool set; ask publishes an input request, read_data reads",
    replay: true,
    async run(host) {
      const seen: AgentCall[] = [];
      const results: unknown[] = [];
      const { s, run } = await start(host, {
        adapters: {
          scripted: scriptedAdapter({
            standIns: {
              ...happy,
              async *Draft(call, { signal }) {
                seen.push(call);
                const tool = (name: string) => call.tools.find((t) => t.name === name);
                const data = await tool("read_data")?.run({}, { signal });
                yield { type: "tool", name: "read_data", output: data };
                results.push({ read: data });
                const asked = await tool("ask")?.run(
                  {
                    message: "Which angle?",
                    schema: {
                      type: "object",
                      properties: { angle: { type: "string", title: "Angle" } },
                      required: ["angle"],
                    },
                  },
                  { signal },
                );
                yield { type: "tool", name: "ask", output: asked };
                results.push({ asked });
                await write(call, "/draft.md", "# Tides\n");
                yield { type: "result", outputs: { title: "Tides" } };
              },
              Review(call) {
                seen.push(call);
                return { outputs: { verdict: "ok" } };
              },
            },
          }),
        },
      });
      const data = s.engine.data("r1");
      await eventually(
        () => !!data?.list().some((i) => i.record.type === "request"),
        "the ask's request",
      );
      const request = data?.list().find((i) => i.record.type === "request");
      check(
        request?.record.type === "request" && request.record.request.message === "Which angle?",
        `the request is published on Draft: ${json(request)}`,
      );
      const outcome = await data?.answer(
        { instance: "root", state: "Draft", key: request?.record.key as string },
        { action: "accept", value: { angle: "the moon" } },
        user,
      );
      check(outcome?.accepted, `the answer is accepted: ${json(outcome)}`);
      await run.finished;
      // By state and kind: the replay mode calls the agents again in copies of the run.
      const draftCall = seen.find((c) => c.source.state === "Draft") as AgentCall;
      const reviewCall = seen.find((c) => c.source.state === "Review") as AgentCall;
      check(
        json(draftCall.tools.map((t) => t.name)) === json(["ask", "read_data"]) &&
          json(draftCall.ownTools) === json(["web_search"]),
        `Draft gets its tool set: ${json(draftCall.tools.map((t) => t.name))} ${json(draftCall.ownTools)}`,
      );
      check(
        reviewCall.tools.length === 0 && reviewCall.ownTools.length === 0,
        "Review lists no tools, and gets none",
      );
      const read = (results.find((r) => "read" in (r as object)) as { read: unknown }).read;
      const asked = (results.find((r) => "asked" in (r as object)) as { asked: unknown }).asked;
      check(
        json(read) === json({ state: "Draft", visit: 1, variables: { topic: "tides" }, files: [] }),
        `read_data reads the run data: ${json(read)}`,
      );
      check(
        json(asked) === json({ action: "accept", value: { angle: "the moon" }, answeredBy: user }),
        `ask returns the answer: ${json(asked)}`,
      );
      const entries = await readEntries(s.history, "r1");
      check(
        entries.some((e) => e.type === "answer" && json(e.actor) === json(user)),
        "the answer is recorded",
      );
      const draft = (await agentEntries(s))[0];
      check(
        json(draft.events.map((e) => e.type === "tool" && e.name)) === json(["read_data", "ask"]),
        `the summarised events name the tool calls: ${json(draft.events)}`,
      );
    },
  },
  {
    name: "agents: a reload while a call waits on its ask; the answer given after it goes on with the call",
    replay: true,
    async run(host) {
      const angle: AgentTool["inputSchema"] = {
        type: "object",
        properties: { angle: { type: "string", title: "Angle" } },
        required: ["angle"],
      };
      const scripted = scriptedAdapter({
        standIns: {
          ...happy,
          async *Draft(call, { signal }) {
            const ask = call.tools.find((t) => t.name === "ask") as AgentTool;
            yield { type: "text", text: "Thinking about the angle." };
            const asked = (await ask.run(
              { message: "Which angle?", schema: angle },
              { signal },
            )) as {
              value: { angle: string };
            };
            yield { type: "tool", name: "ask", input: { message: "Which angle?" }, output: asked };
            await write(call, "/draft.md", `# Tides: ${asked.value.angle}\n`);
            yield { type: "result", outputs: { title: `Tides: ${asked.value.angle}` } };
          },
        },
      });
      const { s } = await start(host, { adapters: { scripted } });
      const first = s.engine.data("r1");
      await eventually(
        () => !!first?.list().some((i) => i.record.type === "request"),
        "the ask's request",
      );
      await s.history.settled("r1");
      // The host died here, the call waiting on its ask: a new engine over the same store resumes.
      const second = s.another();
      const resumed = await second.history.resume("r1");
      const data = second.engine.data("r1");
      const request = data?.list().find((i) => i.record.type === "request");
      check(
        request?.record.type === "request" &&
          request.record.request.message === "Which angle?" &&
          request.record.request.status === "open",
        `the ask is still open after the reload: ${json(request)}`,
      );
      const outcome = await data?.answer(
        { instance: "root", state: "Draft", key: request?.record.key as string },
        { action: "accept", value: { angle: "the moon" } },
        user,
      );
      check(outcome?.accepted, `the answer is accepted: ${json(outcome)}`);
      const end = await resumed.finished;
      check(end.event === "approved", `the run ends approved: ${json(end)}`);
      check((await failedSteps(s)).length === 0, `no step failed: ${json(await failedSteps(s))}`);
      const text = await readText(s, "draft.md");
      check(text === "# Tides: the moon\n", `the call went on with the answer: ${json(text)}`);
      const drafts = (await agentEntries(s)).filter((e) => e.state === "Draft");
      check(drafts.length === 1, `the call is recorded once: ${json(drafts)}`);
      check(
        !drafts[0].error && json(drafts[0].outputs) === json({ title: "Tides: the moon" }),
        `the recorded call has the answer's outputs: ${json(drafts[0])}`,
      );
      check(
        drafts[0].events.some((e) => e.type === "tool" && e.name === "ask"),
        `the recorded call names its ask: ${json(drafts[0].events)}`,
      );
      const answers = (await readEntries(s.history, "r1")).filter((e) => e.type === "answer");
      check(answers.length === 1, `the person was asked once: ${json(answers)}`);
    },
  },
  {
    name: "agents: a call its asks split into turns keeps one call's rules: undeclared writes undone, usage summed, asks numbered on",
    replay: true,
    async run(host) {
      const text: AgentTool["inputSchema"] = {
        type: "object",
        properties: { answer: { type: "string", title: "Answer" } },
        required: ["answer"],
      };
      const scripted = scriptedAdapter({
        standIns: {
          ...happy,
          async *Draft(call, { signal }) {
            const ask = call.tools.find((t) => t.name === "ask") as AgentTool;
            const answerOf = async (message: string) =>
              (
                (await ask.run({ message, schema: text }, { signal })) as {
                  value: { answer: string };
                }
              ).value.answer;
            await write(call, "/scratch.txt", "notes\n");
            yield { type: "usage", usage: { inputTokens: 5 } };
            const angle = await answerOf("Which angle?");
            yield { type: "usage", usage: { inputTokens: 7 } };
            const tone = await answerOf("Which tone?");
            yield { type: "usage", usage: { inputTokens: 11 } };
            await write(call, "/draft.md", `# Tides: ${angle}, ${tone}\n`);
            yield { type: "result", outputs: { title: "Tides" } };
          },
        },
      });
      const { s, run } = await start(host, { adapters: { scripted } });
      const data = s.engine.data("r1");
      const answer = async (message: string, value: string) => {
        await eventually(
          () =>
            !!data
              ?.list()
              .some(
                (i) =>
                  i.record.type === "request" &&
                  i.record.request.message === message &&
                  i.record.request.status === "open",
              ),
          `the ask "${message}"`,
        );
        const item = data
          ?.list()
          .find((i) => i.record.type === "request" && i.record.request.message === message);
        await data?.answer(
          { instance: "root", state: "Draft", key: item?.record.key as string },
          { action: "accept", value: { answer: value } },
          user,
        );
        return item?.record.key;
      };
      const first = await answer("Which angle?", "the moon");
      const second = await answer("Which tone?", "calm");
      check(
        first === "agent-ask-1" && second === "agent-ask-2",
        `the asks are numbered across turns: ${first}, ${second}`,
      );
      const end = await run.finished;
      check(end.event === "approved", `the run ends approved: ${json(end)}`);
      check(
        (await readText(s, "draft.md")) === "# Tides: the moon, calm\n",
        `the call has both answers: ${json(await readText(s, "draft.md"))}`,
      );
      check(
        (await readText(s, "scratch.txt")) === undefined,
        "a file the call wrote before its ask, not a declared output, is not kept",
      );
      const drafts = (await agentEntries(s)).filter((e) => e.state === "Draft");
      check(drafts.length === 1, `the call is recorded once: ${json(drafts)}`);
      check(
        drafts[0].usage?.inputTokens === 23,
        `the usage of every turn is summed: ${json(drafts[0].usage)}`,
      );
    },
  },
  {
    name: "agents: an adapter that does not resume holds its ask in the call, in one turn",
    replay: false,
    // Not in the replay mode: this is the limit the mode would show, a reload while the call holds
    // its ask finds the call interrupted (recovery `fail`). Adapters that resume pass it (above).
    async run(host) {
      const scripted = scriptedAdapter({
        standIns: {
          ...happy,
          async Draft(call, { signal }) {
            const ask = call.tools.find((t) => t.name === "ask") as AgentTool;
            const asked = (await ask.run({ message: "Which angle?" }, { signal })) as {
              value: { answer: string };
            };
            await write(call, "/draft.md", `# Tides: ${asked.value.answer}\n`);
            return { outputs: { title: "Tides" } };
          },
        },
      });
      const holding: AgentAdapter = { run: (call, options) => scripted.run(call, options) };
      const { s, run } = await start(host, { adapters: { holding } });
      const data = s.engine.data("r1");
      await eventually(
        () => !!data?.list().some((i) => i.record.type === "request"),
        "the ask's request",
      );
      await data?.answer(
        { instance: "root", state: "Draft", key: "agent-ask-1" },
        { action: "accept", value: { answer: "the moon" } },
        user,
      );
      const end = await run.finished;
      check(end.event === "approved", `the run ends approved: ${json(end)}`);
      check(
        (await readText(s, "draft.md")) === "# Tides: the moon\n",
        "the held ask gave its answer to the call",
      );
      const keys = (await jobStore(s.runStore.files, "r1", "root").list()).map((r) => r.key);
      check(
        json(keys.filter((k) => k.startsWith("agent.Draft"))) === json(["agent.Draft.1"]),
        `the call took one turn: ${json(keys)}`,
      );
    },
  },
  {
    name: "agents: a host tool's result reaches the call as it is, whether the adapter resumes or not",
    replay: true,
    async run(host) {
      const got: unknown[] = [];
      const standIns: Record<string, StandIn> = {
        ...happy,
        async Draft(call, { signal }) {
          const search = call.tools.find((t) => t.name === "web_search") as AgentTool;
          const result = (await search.run({ q: "tides" }, { signal })) as {
            hits: number;
            more: () => number;
          };
          got.push(result.more());
          await write(call, "/draft.md", "# Tides\n");
          return { outputs: { title: "Tides" } };
        },
      };
      const scripted = scriptedAdapter({ standIns });
      // A result that is no data (a function in it): the call gets it; the transcript cannot.
      const web_search: AgentTool = {
        name: "web_search",
        description: "Searches.",
        inputSchema: { type: "object" },
        run: async () => ({ hits: 1, more: () => 2 }),
      };
      const holding: AgentAdapter = { run: (call, options) => scripted.run(call, options) };
      const sets: Array<Record<string, AgentAdapter>> = [{ scripted }, { holding }];
      for (const adapters of sets) {
        got.length = 0;
        const { s, run } = await start(host, { adapters, tools: { web_search } });
        const end = await run.finished;
        check(end.event === "approved", `${Object.keys(adapters)}: approved: ${json(end)}`);
        check(got[0] === 2, `${Object.keys(adapters)}: the tool's result as it is: ${json(got)}`);
        check((await failedSteps(s)).length === 0, "no step failed");
      }
    },
  },
  {
    name: "agents: an alternative of a call its ask split into turns inherits or copies the call",
    replay: true,
    async run(host) {
      let calls = 0;
      const scripted = scriptedAdapter({
        standIns: {
          ...happy,
          async *Draft(call, { signal }) {
            calls++;
            const ask = call.tools.find((t) => t.name === "ask") as AgentTool;
            const asked = (await ask.run({ message: "Which angle?" }, { signal })) as {
              value: { answer: string };
            };
            await write(call, "/draft.md", `# Tides: ${asked.value.answer}\n`);
            yield { type: "result", outputs: { title: "Tides" } };
          },
        },
      });
      const { s, run } = await start(host, { adapters: { scripted } });
      const data = s.engine.data("r1");
      await eventually(
        () => !!data?.list().some((i) => i.record.type === "request"),
        "the ask's request",
      );
      await data?.answer(
        { instance: "root", state: "Draft", key: "agent-ask-1" },
        { action: "accept", value: { answer: "the moon" } },
        user,
      );
      await run.finished;
      const entriesOf = async (r: string) => {
        const out: HistoryEntry[] = [];
        for await (const e of s.history.entries(r, "root")) out.push(e);
        return out;
      };
      const entries = await entriesOf("r1");
      const first = entries.find((e) => e.type === "step") as HistoryEntry;
      const recorded = entries.find((e) => e.type === "agent") as HistoryEntry;
      const branch = async (alt: string, at: string, jobs?: Record<string, "recorded">) => {
        const before = calls;
        await s.history.alternative({ run: "r1", at, alt, owner: user, ...(jobs ? { jobs } : {}) });
        const end = await (await s.history.resume(alt)).finished;
        const agents = (await entriesOf(alt)).filter((e) => e.type === "agent" && e.stamp > at);
        return { end, called: calls - before, agents };
      };
      // From before the call, its jobs copied: every turn is, and nothing is asked or called.
      const copied = await branch("r2", first.stamp, { agent: "recorded" });
      check(
        copied.end.event === "approved",
        `copied: the alternative ends approved: ${json(copied.end)}`,
      );
      if (!host.replay) check(copied.called === 0, `copied: no call: ${copied.called}`);
      // From the call's record, live: the call is the alternative's own, never made again.
      const inherited = await branch("r3", recorded.stamp);
      check(
        inherited.end.event === "approved",
        `inherited: the alternative ends approved: ${json(inherited.end)}`,
      );
      if (!host.replay) check(inherited.called === 0, `inherited: no call: ${inherited.called}`);
      check(
        inherited.agents.every((e) => e.type === "agent" && e.state !== "Draft"),
        `inherited: Draft is not recorded again: ${json(inherited.agents)}`,
      );
    },
  },
  {
    name: "agents: hosts register adapters by name; a run binds a default and overrides",
    replay: true,
    async run(host) {
      const adapters = {
        a: scriptedAdapter({ standIns: happy }),
        b: scriptedAdapter({ standIns: happy }),
        c: scriptedAdapter({ standIns: happy }),
      };
      const cases: Array<[EngineEvents["instance.started"]["agents"] | undefined, string[]]> = [
        [{ default: "a" }, ["a", "a"]],
        [{ default: "a", states: { Review: "b" } }, ["a", "b"]],
        [{ default: "a", processes: { Paper: "c" }, states: { "Paper/Draft": "b" } }, ["b", "c"]],
        [undefined, ["a", "a"]],
      ];
      for (const [binding, expected] of cases) {
        const { s, run } = await start(host, { adapters, default: "a" }, { binding });
        await run.finished;
        const used = (await agentEntries(s)).map((e) => e.adapter);
        check(
          json(used) === json(expected),
          `${json(binding)} binds ${json(expected)}: ${json(used)}`,
        );
      }
      // An adapter the host has not registered refuses the run at start.
      let refused: unknown;
      await start(host, { adapters }, { binding: { default: "x" } }).catch((e) => {
        refused = e;
      });
      check(
        refused instanceof EngineConfigError &&
          refused.message.includes(
            'Paper/Draft needs the agent adapter "x", which is not registered',
          ),
        `an unknown adapter refuses the run at start: ${String(refused)}`,
      );
    },
  },
  {
    name: "agents: replay never calls an agent; a resumed run does not call a recorded visit",
    replay: true,
    async run(host) {
      let calls = 0;
      const standIns: Record<string, StandIn> = {
        async Draft(call) {
          calls++;
          await write(call, "/draft.md", "# Tides\n");
          return { outputs: { title: "Tides" } };
        },
        Review: () => ({ outputs: { verdict: "ok" } }),
      };
      const agents = createAgents({ adapters: { scripted: scriptedAdapter({ standIns }) } });
      const s = await setup(host, paperLibrary(), { agents });
      const run = await s.engine.start({
        process: s.hashes.get("Paper") as string,
        actor: user,
        runId: "r1",
        parameters: { topic: "tides" },
      });
      // Hold the gate: Draft's call is done, its step is not committed.
      run.control.hold();
      await eventually(() => run.control.held.length === 1, "Draft's proposal");
      // The replay mode calls it again in copies of the run: counted only without it.
      const once = () => host.replay !== undefined || calls === 1;
      check(once(), "Draft is called once");
      // Restore at every stamp: no agent is called.
      const all: HistoryEntry[] = [];
      for await (const e of s.history.entries("r1", "root")) all.push(e);
      for (const e of all) await s.history.restore("r1", e.stamp);
      check(once(), "restoring calls no agent");
      const state = await s.history.restore("r1");
      check(
        state.instances[0].variables.title === "Tides" &&
          (await state.read("root", "draft.md")) === "# Tides\n",
        "restore feeds the outputs and files back",
      );
      // Another engine resumes the stopped run: Draft's visit runs again without its agent.
      const other = s.another();
      const resumed = await other.history.resume("r1");
      const end = await resumed.finished;
      check(end.event === "approved", `the resumed run ends approved: ${json(end)}`);
      check(once(), `Draft is not called again: ${calls}`);
    },
  },
  {
    name: "agents: a working agent state shows a progress display block",
    replay: false,
    // Not in the replay mode: its agent call waits for the scenario's signal, which no reload
    // gets: a reload never rests.
    async run(host) {
      let finish: () => void = () => {};
      const done = new Promise<void>((resolve) => {
        finish = resolve;
      });
      const { s, run } = await start(host, {
        adapters: {
          scripted: scriptedAdapter({
            standIns: {
              ...happy,
              async *Draft(call) {
                yield { type: "text", text: "Reading the topic\nOutlining" };
                yield { type: "tool", name: "web_search", input: { q: "tides" } };
                yield { type: "usage", usage: { outputTokens: 12 } };
                await done;
                await write(call, "/draft.md", "# Tides\n");
                yield { type: "result", outputs: { title: "Tides" }, summary: "drafted" };
              },
            },
          }),
        },
      });
      const data = s.engine.data("r1");
      const progress = () =>
        data?.list().find((i) => i.record.type === "view" && i.record.key === PROGRESS_KEY)?.record;
      await eventually(() => {
        const p = progress();
        const first = p?.type === "view" ? p.blocks[0] : undefined;
        return first?.kind === "markdown" && first.text.includes("outputTokens 12");
      }, "the progress block with usage");
      const p = progress();
      const first = p?.type === "view" ? p.blocks[0] : undefined;
      const text = first?.kind === "markdown" ? first.text : "";
      for (const part of [
        "**Working** (scripted, fast)",
        "> Reading the topic",
        "> Outlining",
        "> tool web_search",
        "Tool calls: 1",
      ]) {
        check(text.includes(part), `the progress shows "${part}":\n${text}`);
      }
      finish();
      await run.finished;
      const shown = (await readEntries(s.history, "r1")).filter(
        (e) => e.type === "show" && e.key === PROGRESS_KEY,
      );
      check(shown.length > 1, "the progress is recorded as it changes");
    },
  },
];

agentScenarios.push({
  name: "agents: an answerer agent answers through the A2UI profile as its own actor",
  replay: true,
  async run(host) {
    const s = await setup(host, expenseLibrary(), { policy: everyone, views: true });
    const run = await s.engine.start({
      process: s.hashes.get("Expense") as string,
      actor: user,
      runId: "r1",
    });
    const calls: AgentCall[] = [];
    const helper: Actor = { kind: "agent", id: "helper", name: "Helper" };
    const stop = await answerer({
      views: s.views as StateViews,
      run: "r1",
      actor: helper,
      adapter: {
        run(call, options) {
          calls.push(call);
          return scriptedAdapter({
            standIns: { Collect: () => ({ outputs: { title: "Taxi", amount: 12 } }) },
          }).run(call, options);
        },
      },
    });
    try {
      // Review's approval is addressed to people: the answerer leaves it; a person answers.
      const data = s.engine.data("r1");
      await eventually(
        () => !!data?.list().some((i) => i.record.key === "ok"),
        "Review's approval request",
      );
      const ok = await data?.answer(
        { instance: "root", state: "Review", key: "ok" },
        { action: "accept", value: { decision: "approve" } },
        user,
      );
      check(ok?.accepted, `the person answers the approval: ${json(ok)}`);
      const end = await run.finished;
      check(end.event === "approve", `the run ends approved: ${json(end)}`);
    } finally {
      stop();
    }
    check(calls.length === 1, `the answerer is called once, for details: ${calls.length}`);
    const call = calls[0];
    check(
      call.prompt.includes("Describe the expense"),
      `its prompt has the message:\n${call.prompt}`,
    );
    check(
      json(Object.keys(call.outputs.properties ?? {})) === json(["title", "amount"]),
      `its outputs are the answer schema: ${json(call.outputs)}`,
    );
    const answers = (await readEntries(s.history, "r1")).filter((e) => e.type === "answer");
    check(
      json(answers.map((e) => e.actor)) === json([helper, user]),
      `the answers are recorded with their actors: ${json(answers)}`,
    );
  },
});

/** Paper with Draft's agent options changed. */
function paperWith(agent: Record<string, unknown>): Record<string, string> {
  const files = paperLibrary();
  const chart = JSON.parse(files["Paper/process.fsm.json"]);
  const draft = chart.states.find((s: { key: string }) => s.key === "Draft");
  draft.agent = { ...draft.agent, ...agent };
  files["Paper/process.fsm.json"] = file(chart);
  return files;
}

agentScenarios.push(
  {
    name: "agents: a state that exits aborts its agent call; nothing is recorded",
    replay: false,
    // Not in the replay mode: its agent call waits until it is aborted, which no reload does: a
    // reload never rests.
    async run(host) {
      let aborted = false;
      let started = false;
      const agents = createAgents({
        adapters: {
          scripted: scriptedAdapter({
            standIns: {
              ...happy,
              async *Draft(_call, { signal }) {
                started = true;
                yield { type: "text", text: "working" };
                await new Promise<void>((resolve) =>
                  signal.addEventListener("abort", () => {
                    aborted = true;
                    resolve();
                  }),
                );
              },
            },
          }),
        },
      });
      const s = await setup(host, paperLibrary(), { agents });
      const run = await s.engine.start({
        process: s.hashes.get("Paper") as string,
        actor: user,
        runId: "r1",
        parameters: { topic: "tides" },
      });
      await eventually(() => started, "the call");
      await run.control.force("failed", { actor: user });
      const end = await run.finished;
      check(end.event === "done", `the run goes on: ${json(end)}`);
      await eventually(() => aborted, "the adapter's signal");
      const entries = await agentEntries(s);
      check(entries.length === 0, `an aborted call is not recorded: ${json(entries)}`);
    },
  },
  {
    name: "agents: a call past the agent's timeout is a failed step check",
    replay: true,
    async run(host) {
      const agents = createAgents({
        adapters: {
          scripted: scriptedAdapter({
            standIns: {
              ...happy,
              async *Draft(_call, { signal }) {
                yield { type: "text", text: "slow" };
                await new Promise((_, reject) =>
                  signal.addEventListener("abort", () => reject(signal.reason)),
                );
              },
            },
          }),
        },
      });
      const s = await setup(host, paperWith({ timeout: 20 }), { agents });
      const run = await s.engine.start({
        process: s.hashes.get("Paper") as string,
        actor: user,
        runId: "r1",
        parameters: { topic: "tides" },
      });
      await run.finished;
      const failed = await failedSteps(s);
      check(
        json(failed.map((e) => e.facts)) ===
          json([{ check: "agent", message: "the agent timed out after 20 ms" }]),
        `the timeout fails the step: ${json(failed)}`,
      );
    },
  },
  {
    name: 'agents: an agent\'s timeout given as a duration ("20ms") is its timeout too (#438)',
    replay: true,
    async run(host) {
      const agents = createAgents({
        adapters: {
          scripted: scriptedAdapter({
            standIns: {
              ...happy,
              async *Draft(_call, { signal }) {
                yield { type: "text", text: "slow" };
                await new Promise((_, reject) =>
                  signal.addEventListener("abort", () => reject(signal.reason)),
                );
              },
            },
          }),
        },
      });
      const s = await setup(host, paperWith({ timeout: "20ms" }), { agents });
      const run = await s.engine.start({
        process: s.hashes.get("Paper") as string,
        actor: user,
        runId: "r1",
        parameters: { topic: "tides" },
      });
      await run.finished;
      const failed = await failedSteps(s);
      check(
        json(failed.map((e) => e.facts)) ===
          json([{ check: "agent", message: "the agent timed out after 20 ms" }]),
        `the timeout fails the step: ${json(failed)}`,
      );
    },
  },
);
