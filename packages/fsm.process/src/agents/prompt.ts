// The prompt builder: an agent state's prompt from what the chart declares (as process-with-history
// built it), and its declared output variables as a JSON Schema.
import {
  type DataSpecs,
  isPathPattern,
  type JsonSchema,
  type SpawnOrigin,
  type StateInfo,
} from "../core/index.ts";

/** A composite state above an agent state: what the prompt's "Where this state sits" shows of it. */
export type AncestorInfo = {
  key: string;
  description?: string;
  outcome?: string;
  /** Its declared inputs: inherited by every state inside it (values and presence shown). */
  inputs?: DataSpecs;
};

export type PromptInput = {
  state: StateInfo;
  /** The state's prompt file, `prompts/<State>.md`. */
  instructions: string;
  /** The instance's variables (the declared input variables are shown). */
  variables: Record<string, unknown>;
  /** Whether each declared input file is there, by path. */
  present: Record<string, boolean>;
  /**
   * How the state's previous visit ended, when it was left with a reason: about the agent's work or
   * about its inputs (a person's answer sent back), so the prompt blames no one (#323).
   */
  previousReason?: string;
  /** On a first visit, the reason the step that entered the state gave (#342). */
  enteredReason?: string;
  /** The process: its name and its manifest's description. */
  process?: { name: string; description?: string };
  /**
   * The states above this one, from the chart's root (the process) down to its parent: their
   * descriptions, outcomes and declared inputs reach the call (state hierarchies, authoring.md).
   */
  ancestors?: AncestorInfo[];
  /** A child instance's origin: the parent's process and the state that spawned it. */
  spawnedBy?: SpawnOrigin;
};

/** The state's declared input variables with their values (copies): a call's `inputs`. */
export function declaredInputs(
  state: Pick<StateInfo, "inputs">,
  variables: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const v of state.inputs?.variables ?? []) out[v.name] = structuredClone(variables[v.name]);
  return out;
}

/** The prompt of an agent call. */
export function buildPrompt(input: PromptInput): string {
  const { state, variables, present } = input;
  const lines: string[] = [`# ${state.path.join(" › ")}`, ""];
  if (state.description) lines.push(state.description, "");
  if (state.outcome) lines.push(`Expected outcome: ${state.outcome}`, "");
  lines.push("Every path below is relative to the folder of files you are given.", "");

  lines.push(...whereItSits(input));

  lines.push("## Inputs", "");
  const inputs = state.inputs ?? {};
  const values = declaredInputs(state, variables);
  for (const f of inputs.files ?? []) {
    const kind = f.required ? "required" : "optional";
    const status = present[f.path] ? "present" : f.required ? "MISSING" : "absent";
    lines.push(`- \`${f.path}\` (${kind}; ${status})${about(f.description)}`);
  }
  for (const v of inputs.variables ?? []) {
    const value = JSON.stringify(values[v.name] ?? null);
    lines.push(`- variable \`${v.name}\` = ${value}${about(v.description)}`);
  }
  if (!inputs.files?.length && !inputs.variables?.length) lines.push("- none");
  lines.push("");

  lines.push("## Outputs", "");
  const outputs = state.outputs ?? {};
  for (const f of outputs.files ?? []) {
    if (isPathPattern(f.path)) {
      const kind = f.required === false ? "optional" : "at least one";
      lines.push(`- any file matching \`${f.path}\` (${kind})${about(f.description)}`);
      continue;
    }
    lines.push(
      `- \`${f.path}\`${f.required === false ? " (optional)" : ""}${about(f.description)}`,
    );
  }
  for (const v of outputs.variables ?? []) {
    const optional = v.required === false ? " (optional)" : "";
    lines.push(
      `- variable \`${v.name}\`${optional}, returned in your result's outputs${about(v.description)}`,
    );
  }
  if (!outputs.files?.length && !outputs.variables?.length) lines.push("- none");
  lines.push("");
  if (outputs.files?.some((f) => isPathPattern(f.path))) {
    lines.push(
      "In a pattern, `*` matches any name within one folder, `?` one character, and `**` any folders below.",
    );
  }
  lines.push("Change no other file in this folder: other changes in it are not kept.", "");

  if (input.previousReason) {
    lines.push(
      "## How the previous visit ended",
      "",
      input.previousReason,
      "",
      "This is why the process came back to this state. It may be about your earlier work, or about inputs that changed since: check the inputs before you act on it.",
      "",
    );
  }
  if (input.enteredReason) {
    lines.push(
      "## Why the process came here",
      "",
      input.enteredReason,
      "",
      "This is the reason the step that entered this state gave.",
      "",
    );
  }
  lines.push("## Instructions", "", input.instructions.trim(), "");
  return lines.join("\n");
}

const about = (description: string | undefined) => (description ? ` — ${description}` : "");

/** ` — <description> Expected outcome: <outcome>`, of what is given. */
const aboutState = (description: string | undefined, outcome: string | undefined) => {
  const parts = [description, outcome ? `Expected outcome: ${outcome}` : undefined].filter(Boolean);
  return parts.length ? ` — ${parts.join(" ")}` : "";
};

/**
 * The "Where this state sits" section: a spawned child's origin, the process, then each composite
 * state above this one (outermost first) with its description, outcome and the inputs it declares
 * that this state does not (their values and presence). Empty when there is nothing to say.
 */
function whereItSits(input: PromptInput): string[] {
  const { state, variables, present } = input;
  const ancestors = input.ancestors ?? [];
  const ownFiles = new Set((state.inputs?.files ?? []).map((f) => f.path));
  const ownVariables = new Set((state.inputs?.variables ?? []).map((v) => v.name));
  const shownFiles = new Set<string>();
  const shownVariables = new Set<string>();
  /** The inputs an ancestor declares that this state, or an ancestor before it, does not. */
  const inherited = (inputs: DataSpecs | undefined): string[] => {
    const out: string[] = [];
    for (const f of inputs?.files ?? []) {
      if (ownFiles.has(f.path) || shownFiles.has(f.path)) continue;
      shownFiles.add(f.path);
      const kind = f.required ? "required" : "optional";
      const status = present[f.path] ? "present" : f.required ? "MISSING" : "absent";
      out.push(`  - \`${f.path}\` (${kind}; ${status})${about(f.description)}`);
    }
    for (const v of inputs?.variables ?? []) {
      if (ownVariables.has(v.name) || shownVariables.has(v.name)) continue;
      shownVariables.add(v.name);
      const value = JSON.stringify(variables[v.name] ?? null);
      out.push(`  - variable \`${v.name}\` = ${value}${about(v.description)}`);
    }
    return out;
  };

  const lines: string[] = [];
  const origin = input.spawnedBy;
  if (origin) {
    const parent = aboutState(origin.processDescription, origin.processOutcome);
    lines.push(`- Part of the process ${origin.process}${parent}`);
    const spawning = aboutState(origin.description, origin.outcome);
    lines.push(`- Started by its state ${origin.path.join(" › ")}${spawning}`);
    lines.push(...spawnContext(origin, [...ancestors.map((a) => a.inputs), state.inputs]));
  }
  const [root, ...composites] = ancestors;
  if (root || input.process) {
    const name = input.process?.name ?? root?.key ?? "";
    const description = root?.description ?? input.process?.description;
    const rootInputs = inherited(root?.inputs);
    const text = aboutState(description, root?.outcome);
    if (text || rootInputs.length) lines.push(`- Process ${name}${text}`, ...rootInputs);
  }
  for (let i = 0; i < composites.length; i++) {
    const a = composites[i];
    const own = inherited(a.inputs);
    const text = aboutState(a.description, a.outcome);
    if (!text && !own.length) continue;
    const path = ancestors
      .slice(0, i + 2)
      .map((s) => s.key)
      .join(" › ");
    lines.push(`- Inside ${path}${text}`, ...own);
  }
  if (!lines.length) return [];
  return ["## Where this state sits", "", ...lines, ""];
}

/**
 * The spawning state's declared inputs a child kept (their values at spawn time), under its
 * "Started by" line: read-only context. A name this state or an ancestor declares is left out (its
 * own value is shown there); the parent's files are named, not given (a path this state or an
 * ancestor declares is left out too).
 */
function spawnContext(origin: SpawnOrigin, own: Array<DataSpecs | undefined>): string[] {
  const declared = new Set(own.flatMap((specs) => (specs?.variables ?? []).map((v) => v.name)));
  const ownPaths = new Set(own.flatMap((specs) => (specs?.files ?? []).map((f) => f.path)));
  const out: string[] = [];
  for (const v of origin.inputs?.variables ?? []) {
    if (declared.has(v.name)) continue;
    const cut =
      v.cut !== undefined
        ? ` (cut: the first ${v.json.length} of ${v.cut} characters of its JSON)`
        : "";
    out.push(`  - variable \`${v.name}\` = ${v.json}${cut}${about(v.description)}`);
  }
  for (const f of origin.inputs?.files ?? []) {
    if (ownPaths.has(f.path)) continue;
    out.push(`  - \`${f.path}\` (the parent's file, not in your folder)${about(f.description)}`);
  }
  return out;
}

/** The declared output variables as an object schema: what an agent call returns. */
export function outputSchema(outputs: DataSpecs | undefined): JsonSchema {
  const variables = outputs?.variables ?? [];
  const properties: Record<string, JsonSchema> = {};
  // A variable's own schema when the chart gives one (an events table's `event` is an enum of its
  // events, chart.ts).
  for (const v of variables) {
    properties[v.name] = {
      ...(v.schema ?? {}),
      ...(v.description ? { description: v.description } : {}),
    };
  }
  const required = variables.filter((v) => v.required !== false).map((v) => v.name);
  return {
    type: "object",
    properties,
    ...(required.length ? { required } : {}),
    additionalProperties: false,
  };
}
