// A spawned child's agent calls see the inputs its spawning state declares in the parent (its own
// and its ancestors'), with their values at spawn time: the report's subject and the question a
// section answers reach a section writer without the chart copying them into its parameters. A
// parameter of the same name wins, and the values are a snapshot kept across a restart.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { type AgentCall, createAgents, scriptedAdapter } from "../../src/agents/index.ts";
import { setup, user } from "../../src/conformance/engine-scenarios.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const host = { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) };
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const tick = () => new Promise((r) => setTimeout(r, 5));

/** Report (root input `subject`) › Prepare, then Sections (input `question`) › Fan › Section. */
function library(spawnParameters?: Record<string, string>, childInputs?: string[], hold = false) {
  return {
    "Report/process.json": json({ name: "Report", version: 1, description: "A report." }),
    "Report/process.fsm.json": json({
      key: "Report",
      description: "Write a report.",
      outcome: "report.md.",
      inputs: { variables: [{ name: "subject", description: "What the report is about." }] },
      transitions: [
        ["", "*", "Prepare"],
        ["Prepare", "ready", "Sections"],
        ["Sections", "done", ""],
      ],
      states: [
        {
          key: "Prepare",
          description: "Set the subject and the question.",
          outcome: "Both set.",
          outputs: { variables: [{ name: "subject" }, { name: "question" }] },
          events: { ready: "Ready." },
        },
        {
          key: "Sections",
          description: "Write the sections.",
          outcome: "Every section written.",
          inputs: {
            variables: [{ name: "question", description: "The question the sections answer." }],
          },
          transitions: [
            ["", "*", "Fan"],
            ["Fan", "done", ""],
          ],
          states: [
            {
              key: "Fan",
              description: "One child per section.",
              outcome: "Every section is written.",
              spawns: ["Section"],
              spawn: {
                forEach: "[1]",
                key: '"s" + string(item)',
                process: "Section",
                ...(spawnParameters ? { parameters: spawnParameters } : {}),
              },
              events: [
                {
                  event: "done",
                  description: "Every child ended.",
                  when: 'size(children) > 0 && children.all(c, c.status == "done")',
                },
              ],
            },
          ],
        },
      ],
    }),
    "Report/triggers/t.ts": `export const Prepare = { watch: [], observe: () => ({ event: "ready", assign: { subject: "tides", question: "Why do tides rise?" } }) };\n`,
    "Section/process.json": json({
      name: "Section",
      version: 1,
      description: "One section.",
      parameters: { type: "object", properties: { question: { type: "string" } } },
    }),
    "Section/process.fsm.json": json({
      key: "Section",
      description: "Write one section of a report.",
      transitions: [
        ["", "*", hold ? "Hold" : "Work"],
        ...(hold ? [["Hold", "go", "Work"]] : []),
        ["Work", "worked", ""],
      ],
      states: [
        ...(hold
          ? [{ key: "Hold", description: "Wait.", outcome: "Go.", events: { go: "Go." } }]
          : []),
        {
          key: "Work",
          description: "Write the section.",
          outcome: "text holds it.",
          ...(childInputs ? { inputs: { variables: childInputs.map((name) => ({ name })) } } : {}),
          outputs: { variables: [{ name: "text" }] },
          events: { worked: "Written." },
        },
      ],
    }),
    "Section/prompts/Work.md": "Write it.\n",
    "Section/triggers/t.ts": `${hold ? "export const Hold = { watch: [], observe: () => undefined };\n" : ""}export const Work = { watch: ["var:text"], observe: (d: any) => (d.get("var:text") ? "worked" : undefined) };\n`,
  };
}

/** The agents hook: each call's prompt recorded. */
function recordingAgents() {
  const prompts: string[] = [];
  const agents = createAgents({
    adapters: {
      scripted: scriptedAdapter({
        standIns: {
          Work(call: AgentCall) {
            prompts.push(call.prompt);
            return { outputs: { text: "Tides." } };
          },
        },
      }),
    },
  });
  return { prompts, agents };
}

const origin = (lines: string[]) =>
  [
    "- Started by its state Report › Sections › Fan — One child per section. Expected outcome: Every section is written.",
    ...lines,
    "- Process Section — Write one section of a report.",
  ].join("\n");

describe("a spawned child's agent calls see the spawning state's inputs", () => {
  it("with their values at spawn time", async () => {
    const { prompts, agents } = recordingAgents();
    const s = await setup(host, library(), { agents });
    const run = await s.engine.start({
      process: s.hashes.get("Report") as string,
      actor: user,
      runId: "r1",
    });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain(
      origin([
        '  - variable `subject` = "tides" — What the report is about.',
        '  - variable `question` = "Why do tides rise?" — The question the sections answer.',
      ]),
    );
  });

  it("but for a name the child receives as a parameter: its own value wins", async () => {
    const { prompts, agents } = recordingAgents();
    const s = await setup(host, library({ question: '"Own question?"' }, ["question"]), {
      agents,
    });
    const run = await s.engine.start({
      process: s.hashes.get("Report") as string,
      actor: user,
      runId: "r1",
    });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(prompts[0]).toContain(
      origin(['  - variable `subject` = "tides" — What the report is about.']),
    );
    expect(prompts[0]).toContain('- variable `question` = "Own question?"');
    expect(prompts[0]).not.toContain("Why do tides rise?");
  });

  it("and keep them across a restart, as they were at spawn time", async () => {
    // The child waits in Hold; the run is resumed by another engine; the parent's question
    // changes; then the child's agent state runs.
    const { prompts, agents } = recordingAgents();
    const first = await setup(host, library(undefined, undefined, true), { agents });
    const run = await first.engine.start({
      process: first.hashes.get("Report") as string,
      actor: user,
      runId: "r1",
    });
    const holding = () => run.snapshot().some((i) => i.machine.path.includes("Hold"));
    for (let i = 0; i < 200 && !holding(); i++) await tick();
    expect(holding()).toBe(true);
    const resumed = await first.another().history.resume("r1");
    await resumed.control.edit(
      "root",
      { variables: { set: { question: "Changed?" } } },
      { actor: user },
    );
    await resumed.control.force("go", { actor: user, instance: "root.1" });
    expect(await resumed.finished).toEqual({ status: "completed", event: "done" });
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain(
      origin([
        '  - variable `subject` = "tides" — What the report is about.',
        '  - variable `question` = "Why do tides rise?" — The question the sections answer.',
      ]),
    );
  });
});
