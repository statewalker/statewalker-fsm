// The prompt builder: an agent state's prompt from its description, outcome, declared inputs (with
// whether each file is there and each variable's value), declared outputs, how the previous visit
// ended and its prompt file; the outputs as a JSON Schema.
import { describe, expect, it } from "vitest";
import { buildPrompt, outputSchema } from "../../src/agents/index.ts";
import type { StateInfo } from "../../src/core/index.ts";

const state: StateInfo = {
  key: "Draft",
  path: ["Paper", "Write", "Draft"],
  description: "Write the first draft.",
  outcome: "draft.md holds a draft.",
  inputs: {
    files: [
      { path: "notes.md", required: true, description: "The notes." },
      { path: "style.md", description: "The style guide." },
    ],
    variables: [{ name: "topic", required: true, description: "What it is about." }],
  },
  outputs: {
    files: [{ path: "draft.md", description: "The draft." }],
    variables: [
      { name: "title", description: "The draft's title." },
      { name: "words", required: false, description: "Its length." },
    ],
  },
  events: {},
  isLeaf: true,
};

describe("buildPrompt", () => {
  it("states the work, the inputs, the outputs and the instructions", () => {
    const prompt = buildPrompt({
      state,
      instructions: "Write in short sentences.\n",
      variables: { topic: "tides" },
      present: { "notes.md": true, "style.md": false },
    });
    expect(prompt).toBe(
      [
        "# Paper › Write › Draft",
        "",
        "Write the first draft.",
        "",
        "Expected outcome: draft.md holds a draft.",
        "",
        "Every path below is relative to the folder of files you are given.",
        "",
        "## Inputs",
        "",
        "- `notes.md` (required; present) — The notes.",
        "- `style.md` (optional; absent) — The style guide.",
        '- variable `topic` = "tides" — What it is about.',
        "",
        "## Outputs",
        "",
        "- `draft.md` — The draft.",
        "- variable `title`, returned in your result's outputs — The draft's title.",
        "- variable `words` (optional), returned in your result's outputs — Its length.",
        "",
        "Change no other file in this folder: other changes in it are not kept.",
        "",
        "## Instructions",
        "",
        "Write in short sentences.",
        "",
      ].join("\n"),
    );
  });

  it("says how the previous visit ended, without blaming the agent (#323)", () => {
    const prompt = buildPrompt({
      state: { ...state, inputs: undefined, outputs: undefined },
      instructions: "Write it.",
      variables: {},
      present: {},
      previousReason: "declared outputs did not change: draft.md",
    });
    expect(prompt).toContain(
      [
        "## Inputs",
        "",
        "- none",
        "",
        "## Outputs",
        "",
        "- none",
        "",
        "Change no other file in this folder: other changes in it are not kept.",
        "",
        "## How the previous visit ended",
        "",
        "declared outputs did not change: draft.md",
        "",
        "This is why the process came back to this state. It may be about your earlier work, or about inputs that changed since: check the inputs before you act on it.",
        "",
        "## Instructions",
      ].join("\n"),
    );
    expect(prompt).not.toMatch(/rejected|Fix exactly/);
  });

  it("words a send-back about the input as what the previous visit ended with (#323)", () => {
    // LoadSpec sent the person's answer back (AskSpec): the agent did nothing wrong.
    const prompt = buildPrompt({
      state: { ...state, inputs: undefined, outputs: undefined },
      instructions: "Load the spec.",
      variables: {},
      present: {},
      previousReason: "design/nope.md does not exist in the repository.",
    });
    expect(prompt).toContain(
      "## How the previous visit ended\n\ndesign/nope.md does not exist in the repository.\n",
    );
    expect(prompt).not.toMatch(/previous attempt|rejected|Fix exactly/);
  });
});

describe("buildPrompt, a first visit entered with a reason (#342)", () => {
  it("says why the process came here, and not that there was a previous visit", () => {
    const prompt = buildPrompt({
      state: { ...state, inputs: undefined, outputs: undefined },
      instructions: "Ask for the spec.",
      variables: {},
      present: {},
      enteredReason: "no spec under docs/",
    });
    expect(prompt).toContain(
      [
        "## Why the process came here",
        "",
        "no spec under docs/",
        "",
        "This is the reason the step that entered this state gave.",
        "",
        "## Instructions",
      ].join("\n"),
    );
    expect(prompt).not.toMatch(/previous visit/);
  });
});

describe("buildPrompt, pattern outputs (#428)", () => {
  it("names the files the agent may write by pattern, and what the pattern means", () => {
    const prompt = buildPrompt({
      state: {
        ...state,
        inputs: undefined,
        outputs: {
          files: [
            { path: "issues/*.md", description: "One file per issue." },
            { path: "docs/adr/**", required: false },
          ],
        },
      },
      instructions: "Split it.",
      variables: {},
      present: {},
    });
    expect(prompt).toContain(
      [
        "## Outputs",
        "",
        "- any file matching `issues/*.md` (at least one) — One file per issue.",
        "- any file matching `docs/adr/**` (optional)",
        "",
        "In a pattern, `*` matches any name within one folder, `?` one character, and `**` any folders below.",
        "Change no other file in this folder: other changes in it are not kept.",
      ].join("\n"),
    );
  });
});

describe("outputSchema", () => {
  it("is an object schema of the declared output variables, the required ones required", () => {
    expect(outputSchema(state.outputs)).toEqual({
      type: "object",
      properties: {
        title: { description: "The draft's title." },
        words: { description: "Its length." },
      },
      required: ["title"],
      additionalProperties: false,
    });
    expect(outputSchema(undefined)).toEqual({
      type: "object",
      properties: {},
      additionalProperties: false,
    });
  });
});

describe("buildPrompt, where the state sits (state hierarchies)", () => {
  const leaf: StateInfo = {
    ...state,
    inputs: { variables: [{ name: "topic", required: true, description: "What it is about." }] },
    outputs: undefined,
  };
  const section = (prompt: string) => {
    const start = prompt.indexOf("## Where this state sits");
    return start < 0 ? undefined : prompt.slice(start, prompt.indexOf("## Inputs"));
  };

  it("shows the process, then each composite above, with the inputs they declare", () => {
    const prompt = buildPrompt({
      state: leaf,
      instructions: "Write it.",
      variables: { topic: "tides", audience: "kids", brief: "b" },
      present: { "brief.md": true },
      process: { name: "Paper", description: "The manifest's description." },
      ancestors: [
        {
          key: "Paper",
          description: "Write a paper for a magazine.",
          outcome: "paper.md, accepted.",
          inputs: { variables: [{ name: "audience", description: "Who reads it." }] },
        },
        {
          key: "Write",
          description: "Write the paper from the brief.",
          outcome: "draft.md is final.",
          inputs: {
            files: [{ path: "brief.md", required: true, description: "The brief." }],
            // Declared by the leaf too, and by the root: shown once, in the leaf's own Inputs.
            variables: [{ name: "topic" }, { name: "audience" }],
          },
        },
      ],
    });
    expect(section(prompt)).toBe(
      [
        "## Where this state sits",
        "",
        "- Process Paper — Write a paper for a magazine. Expected outcome: paper.md, accepted.",
        '  - variable `audience` = "kids" — Who reads it.',
        "- Inside Paper › Write — Write the paper from the brief. Expected outcome: draft.md is final.",
        "  - `brief.md` (required; present) — The brief.",
        "",
        "",
      ].join("\n"),
    );
    expect(prompt.match(/variable `topic`/g)).toHaveLength(1);
  });

  it("takes the manifest's description when the root has none, and skips empty ancestors", () => {
    const prompt = buildPrompt({
      state: leaf,
      instructions: "Write it.",
      variables: {},
      present: {},
      process: { name: "Paper", description: "Write a paper." },
      ancestors: [{ key: "Paper" }, { key: "Write" }],
    });
    expect(section(prompt)).toBe(
      ["## Where this state sits", "", "- Process Paper — Write a paper.", "", ""].join("\n"),
    );
  });

  it("shows a spawned child's origin first", () => {
    const prompt = buildPrompt({
      state: leaf,
      instructions: "Write it.",
      variables: {},
      present: {},
      spawnedBy: {
        process: "Newsletter",
        processDescription: "Write a newsletter.",
        path: ["Newsletter", "Sections"],
        description: "One child per section.",
      },
    });
    expect(section(prompt)).toBe(
      [
        "## Where this state sits",
        "",
        "- Part of the process Newsletter — Write a newsletter.",
        "- Started by its state Newsletter › Sections — One child per section.",
        "",
        "",
      ].join("\n"),
    );
  });

  it("shows the spawning state's inputs a child kept, but for the names it declares", () => {
    const prompt = buildPrompt({
      state: { ...leaf, inputs: { variables: [{ name: "question" }] } },
      instructions: "Write it.",
      variables: { question: "Own?" },
      present: {},
      spawnedBy: {
        process: "Report",
        path: ["Report", "Sections"],
        inputs: {
          variables: [
            { name: "subject", json: '"tides"', description: "What the report is about." },
            { name: "question", json: '"Theirs?"' },
            { name: "notes", json: '"aaaa', cut: 3002 },
          ],
          files: [{ path: "brief.md", description: "The brief." }, { path: "plan.md" }],
        },
      },
      ancestors: [{ key: "Section", inputs: { files: [{ path: "plan.md" }] } }],
    });
    expect(section(prompt)).toBe(
      [
        "## Where this state sits",
        "",
        "- Part of the process Report",
        "- Started by its state Report › Sections",
        '  - variable `subject` = "tides" — What the report is about.',
        '  - variable `notes` = "aaaa (cut: the first 5 of 3002 characters of its JSON)',
        "  - `brief.md` (the parent's file, not in your folder) — The brief.",
        "- Process Section",
        "  - `plan.md` (optional; absent)",
        "",
        "",
      ].join("\n"),
    );
  });

  it("is left out when there is nothing to say", () => {
    const prompt = buildPrompt({
      state: leaf,
      instructions: "Write it.",
      variables: {},
      present: {},
    });
    expect(section(prompt)).toBeUndefined();
  });
});
