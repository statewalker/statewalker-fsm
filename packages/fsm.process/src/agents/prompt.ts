// The prompt builder: an agent state's prompt from what the chart declares (as process-with-history
// built it), and its declared output variables as a JSON Schema.
import { type DataSpecs, isPathPattern, type JsonSchema, type StateInfo } from "../core/index.ts";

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
  lines.push("Change no other file: other changes are not kept.", "");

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
