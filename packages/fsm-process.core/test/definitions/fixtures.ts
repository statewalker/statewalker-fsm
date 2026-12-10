/**
 * A valid process library of two processes: `Review` drafts a document, then spawns `Check` with
 * parameters. Tests copy it and break one rule at a time.
 */
export type Files = Record<string, string>;

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export function reviewChart() {
  return {
    key: "Review",
    description: "Review a document: draft it, then check it.",
    outcome: "A checked draft.",
    transitions: [
      ["", "*", "Draft"],
      ["Draft", "drafted", "Checking"],
      ["Checking", "checked", ""],
    ],
    states: [
      {
        key: "Draft",
        description: "Write the draft.",
        outcome: "draft.md is written.",
        inputs: { variables: [{ name: "doc", required: true, description: "The topic." }] },
        outputs: { files: [{ path: "draft.md", description: "The draft." }] },
        events: { drafted: "The draft is written." },
      },
      {
        key: "Checking",
        description: "Check the draft with the Check sub-process.",
        outcome: "Every check passed.",
        spawns: [{ process: "Check", parameters: { strict: true } }],
        events: {
          checked: { description: "Every check passed.", label: "Checked", source: "Check" },
        },
      },
    ],
  };
}

export function checkChart() {
  return {
    key: "Check",
    description: "Check one draft.",
    outcome: "The draft is checked.",
    transitions: [
      ["", "*", "Run"],
      ["Run", "done", ""],
    ],
    states: [
      {
        key: "Run",
        description: "Run the checks.",
        outcome: "The checks ran.",
        events: { done: "The checks ran." },
      },
    ],
  };
}

export function validLibrary(): Files {
  return {
    "README.md": "Not part of any process.\n",
    "Review/process.json": json({
      name: "Review",
      version: 1,
      description: "Review a document.",
      parameters: {
        type: "object",
        properties: { doc: { type: "string" } },
        required: ["doc"],
      },
    }),
    "Review/process.fsm.json": json(reviewChart()),
    "Review/triggers/review.ts": [
      `import type { TriggerContext } from "@statewalker/fsm-process.core";`,
      `import { exists } from "../lib/files.ts";`,
      ``,
      `export async function* Draft(ctx: TriggerContext) {`,
      `  if (await exists(ctx, "draft.md")) yield "drafted";`,
      `}`,
      ``,
      `export async function* Checking(ctx: TriggerContext) {`,
      `  ctx.propose({ event: "checked" });`,
      `}`,
      ``,
    ].join("\n"),
    "Review/handlers/actions/draft.ts": [
      `export async function Draft(ctx: any): Promise<void> {`,
      `  await ctx.files.write("draft.md", "# Draft\\n");`,
      `}`,
      ``,
    ].join("\n"),
    "Review/lib/files.ts": [
      `export async function exists(ctx: any, path: string): Promise<boolean> {`,
      `  return (await ctx.files.read(path)) !== undefined;`,
      `}`,
      ``,
    ].join("\n"),
    "Review/prompts/_system.md": "You review documents.\n",
    "Review/prompts/Draft.md": "Write the draft about {{doc}}.\n",
    "Review/examples/sample.md": "Not part of the definition.\n",
    "Check/process.json": json({
      name: "Check",
      version: 3,
      description: "Check one draft.",
      parameters: {
        type: "object",
        properties: { strict: { type: "boolean" } },
        additionalProperties: false,
      },
    }),
    "Check/process.fsm.json": json(checkChart()),
    "Check/triggers/run.ts": `export async function* Run() {\n  yield "done";\n}\n`,
  };
}

/** A copy of `files` with `path` replaced (or removed when `text` is undefined). */
export function withFile(files: Files, path: string, text: string | undefined): Files {
  const copy = { ...files };
  if (text === undefined) delete copy[path];
  else copy[path] = text;
  return copy;
}

/** A copy of `files` whose chart at `path` went through `change`. */
export function withJson(files: Files, path: string, change: (value: any) => void): Files {
  const value = JSON.parse(files[path]);
  change(value);
  return withFile(files, path, json(value));
}
