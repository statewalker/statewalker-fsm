// State hierarchies (authoring.md, "State hierarchies"): a composite's declared outputs are the
// contract of what the states inside it produce together. The build checks that something inside
// produces each one (O1); at run time each required one must be present when a leaf's proposal
// leaves the composite. A spawned child's agent calls see where they come from: the parent's
// process and the state that spawned them.
import { describe, expect, it } from "vitest";
import { type AgentCall, createAgents, scriptedAdapter } from "../../src/agents/index.ts";
import { validateLibrary } from "../../src/definitions/index.ts";
import { engineFor, library, user } from "../helpers.ts";

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** P › Write (composite: A then B) › done. `b` is B's config beyond its key and events. */
function composite(
  writeOutputs: Record<string, unknown>,
  b: Record<string, unknown>,
  code: Record<string, string>,
) {
  return library(
    [
      {
        key: "Write",
        description: "Write the piece.",
        outcome: "draft holds it.",
        outputs: writeOutputs,
        transitions: [
          ["", "*", "A"],
          ["A", "next", "B"],
        ],
        states: [
          {
            key: "A",
            description: "Take notes.",
            outcome: "notes.",
            outputs: { variables: [{ name: "notes" }] },
            events: { next: "Next." },
          },
          { key: "B", description: "Draft.", outcome: "Done.", events: { done: "Done." }, ...b },
        ],
      },
    ],
    [
      ["", "*", "Write"],
      ["Write", "done", ""],
    ],
    {
      "triggers/t.ts": [
        `export const A = { watch: [], observe: () => ({ event: "next", assign: { notes: "n" } }) };`,
        `export const B = { watch: [], observe: () => "done" };`,
        ``,
      ].join("\n"),
      ...code,
    },
  );
}

const draft = { variables: [{ name: "draft" }] };

describe("a composite's declared outputs (O1)", () => {
  const o1 = (files: Record<string, string>) =>
    validateLibrary(files).issues.filter((i) => i.rule === "O1");

  it("accepts outputs a state inside declares", () => {
    expect(o1(composite(draft, { outputs: draft }, {}))).toEqual([]);
  });

  it("accepts outputs a table inside sets or writes", () => {
    const files = composite(
      { variables: [{ name: "draft" }], files: [{ path: "out/piece.md" }] },
      {
        outputs: { files: [{ path: "out/piece.md" }] },
        write: [{ path: '"out/piece.md"', content: '"text"' }],
        events: [{ event: "done", description: "Done.", when: "true", set: { draft: '"d"' } }],
      },
      {
        "triggers/t.ts": `export const A = { watch: [], observe: () => ({ event: "next", assign: { notes: "n" } }) };\n`,
      },
    );
    expect(o1(files)).toEqual([]);
  });

  it("accepts outputs a trigger inside assigns", () => {
    const files = composite(
      { variables: [{ name: "flag" }] },
      {},
      {
        "triggers/t.ts": [
          `export const A = { watch: [], observe: () => ({ event: "next", assign: { notes: "n" } }) };`,
          `export const B = { watch: [], observe: () => ({ event: "done", assign: { flag: true } }) };`,
          ``,
        ].join("\n"),
      },
    );
    expect(o1(files)).toEqual([]);
  });

  it("flags outputs nothing inside produces", () => {
    const files = composite(
      { variables: [{ name: "draft" }, { name: "summary" }], files: [{ path: "piece.md" }] },
      { outputs: draft },
      {},
    );
    const issues = o1(files);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ severity: "error", process: "P", path: ["P", "Write"] });
    expect(issues[0].message).toContain('variable "summary", file "piece.md"');
    expect(issues[0].message).not.toContain('"draft"');
  });

  it("checks the root's outputs against the whole chart", () => {
    const files = composite(draft, { outputs: draft }, {});
    const chart = JSON.parse(files["P/process.fsm.json"]);
    chart.outputs = { variables: [{ name: "draft" }, { name: "missing" }] };
    files["P/process.fsm.json"] = json(chart);
    const issues = o1(files);
    expect(issues.map((i) => i.path)).toEqual([["P"]]);
    expect(issues[0].message).toContain('variable "missing"');
  });
});

describe("a composite's outputs at run time", () => {
  it("passes when its leaves produced them by the time it is left", async () => {
    const files = composite(
      draft,
      { outputs: draft },
      {
        "handlers/main/b.ts": `export function B(ctx: any) {\n  ctx.variables.draft = "d";\n}\n`,
      },
    );
    const { engine, hash } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    // A's proposal stays inside Write: its outputs are not checked yet.
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });

  it("fails the proposal that leaves it without a required output", async () => {
    const files = composite(
      draft,
      { outputs: { variables: [{ name: "draft", required: false }] } },
      {},
    );
    const { engine, hash, steps } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(steps.map((s) => s.event)).toEqual(["next", "failed"]);
    expect(steps[1].facts).toEqual({
      check: "outputs",
      message: '"done" leaves composite states without their declared outputs: Write (draft)',
      proposed: "done",
    });
  });

  it("does not check an optional output", async () => {
    const files = composite(
      { variables: [{ name: "draft", required: false }] },
      { outputs: { variables: [{ name: "draft", required: false }] } },
      {},
    );
    const { engine, hash } = await engineFor(files);
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });
});

describe("a spawned child's agent calls", () => {
  it("see the parent's process and the state that spawned the child", async () => {
    const files: Record<string, string> = {
      "Parent/process.json": json({ name: "Parent", version: 1, description: "A parent." }),
      "Parent/process.fsm.json": json({
        key: "Parent",
        description: "Write a newsletter from sections.",
        outcome: "newsletter.md, published.",
        transitions: [
          ["", "*", "Fan"],
          ["Fan", "done", ""],
        ],
        states: [
          {
            key: "Fan",
            description: "One child per section.",
            outcome: "Every section is written.",
            spawns: ["Child"],
            spawn: { forEach: "[1]", key: '"c" + string(item)', process: "Child" },
            events: [
              {
                event: "done",
                description: "Every child ended.",
                when: 'size(children) > 0 && children.all(c, c.status == "done")',
              },
            ],
          },
        ],
      }),
      "Child/process.json": json({ name: "Child", version: 1, description: "One section." }),
      "Child/process.fsm.json": json({
        key: "Child",
        description: "Write one section of a newsletter.",
        transitions: [
          ["", "*", "Work"],
          ["Work", "worked", ""],
        ],
        states: [
          {
            key: "Work",
            description: "Write the section.",
            outcome: "text holds it.",
            outputs: { variables: [{ name: "text" }] },
            events: { worked: "Written." },
          },
        ],
      }),
      "Child/prompts/Work.md": "Write it.\n",
      "Child/triggers/t.ts": `export const Work = { watch: ["var:text"], observe: (d: any) => (d.get("var:text") ? "worked" : undefined) };\n`,
    };
    const prompts: string[] = [];
    const agents = createAgents({
      adapters: {
        scripted: scriptedAdapter({
          standIns: {
            Work(call: AgentCall) {
              prompts.push(call.prompt);
              return { outputs: { text: "News." } };
            },
          },
        }),
      },
    });
    const { engine, bundles } = await engineFor(files, { agents });
    const parent = [...bundles.values()].find((b) => b.manifest.name === "Parent");
    const run = await engine.start({ process: parent?.manifest.hash as string, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain(
      [
        "## Where this state sits",
        "",
        "- Part of the process Parent — Write a newsletter from sections. Expected outcome: newsletter.md, published.",
        "- Started by its state Parent › Fan — One child per section. Expected outcome: Every section is written.",
        "- Process Child — Write one section of a newsletter.",
        "",
        "## Inputs",
      ].join("\n"),
    );
  });
});

describe("an agent call inside a composite", () => {
  it("sees the composite's description, outcome and inherited inputs", async () => {
    const files = library(
      [
        {
          key: "Prepare",
          outputs: { variables: [{ name: "audience" }] },
          events: { ready: "Ready." },
        },
        {
          key: "Write",
          description: "Write the piece for its audience.",
          outcome: "draft holds it.",
          inputs: { variables: [{ name: "audience", description: "Who reads it." }] },
          outputs: draft,
          transitions: [["", "*", "Draft"]],
          states: [
            {
              key: "Draft",
              description: "Draft it.",
              outcome: "draft.",
              outputs: draft,
              events: { done: "Done." },
            },
          ],
        },
      ],
      [
        ["", "*", "Prepare"],
        ["Prepare", "ready", "Write"],
        ["Write", "done", ""],
      ],
      {
        "prompts/Draft.md": "Draft it.\n",
        "triggers/t.ts": [
          `export const Prepare = { watch: [], observe: () => ({ event: "ready", assign: { audience: "kids" } }) };`,
          `export const Draft = { watch: ["var:draft"], observe: (d: any) => (d.get("var:draft") ? "done" : undefined) };`,
          ``,
        ].join("\n"),
      },
    );
    const prompts: string[] = [];
    const agents = createAgents({
      adapters: {
        scripted: scriptedAdapter({
          standIns: {
            Draft(call: AgentCall) {
              prompts.push(call.prompt);
              return { outputs: { draft: "d" } };
            },
          },
        }),
      },
    });
    const { engine, hash } = await engineFor(files, { agents });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(prompts[0]).toContain(
      [
        "## Where this state sits",
        "",
        "- Process P — The test process. Expected outcome: Done.",
        "- Inside P › Write — Write the piece for its audience. Expected outcome: draft holds it.",
        '  - variable `audience` = "kids" — Who reads it.',
        "",
      ].join("\n"),
    );
  });
});
