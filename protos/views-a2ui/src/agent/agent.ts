// PROTOTYPE - throwaway. An agent subscriber: it knows A2UI and nothing else. From a surface's
// resolved components it finds what can be answered (TextFields with a writable `value` binding:
// their label, variant and `checks` give the field's schema: required, number, range, length)
// and what can be run (Buttons with an action event; the `primary` one submits). It answers from
// what it knows, writes through the client layer (setData), presses the button and reads the
// outcome the profile sends back at /meta/actions/<event>.

import type { A2uiClient, ActionOutcome, WriteOutcome } from "../client/a2ui-client.ts";
import { type TreeNode, walk, withTree } from "../client/surface-tree.ts";

export interface AgentInput {
  componentId: string;
  label: string;
  path: string;
  kind: "text" | "longText" | "number";
  required: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  value: unknown;
}

export interface AgentAction {
  componentId: string;
  event: string;
  label: string;
  primary: boolean;
}

export interface SurfaceDescription {
  surfaceId: string;
  title: string;
  inputs: AgentInput[];
  actions: AgentAction[];
}

interface Check {
  condition?: { "@call"?: string; args?: Record<string, unknown> };
}

const textOf = (n: TreeNode): string =>
  [typeof n.props.text === "string" ? n.props.text : "", ...n.children.map(textOf)]
    .filter(Boolean)
    .join(" ");

function inputOf(n: TreeNode): AgentInput | undefined {
  if (n.type !== "TextField" || !n.paths.value) return undefined;
  const calls = ((n.props.checks as Check[] | undefined) ?? []).map((c) => c.condition ?? {});
  const arg = (call: string, key: string) =>
    calls.find((c) => c["@call"] === call)?.args?.[key] as number | undefined;
  const variant = n.props.variant;
  return {
    componentId: n.id,
    label: String(n.props.label ?? n.id),
    path: n.paths.value,
    kind: variant === "number" ? "number" : variant === "longText" ? "longText" : "text",
    required: calls.some((c) => c["@call"] === "required"),
    min: arg("numeric", "min"),
    max: arg("numeric", "max"),
    maxLength: arg("length", "max"),
    value: n.props.value,
  };
}

function actionOf(n: TreeNode, raw: Record<string, unknown> | undefined): AgentAction | undefined {
  if (n.type !== "Button" || !n.action) return undefined;
  const event = (raw?.action as { event?: { name?: string } } | undefined)?.event?.name ?? n.id;
  return { componentId: n.id, event, label: textOf(n), primary: n.props.variant === "primary" };
}

function describeTree(client: A2uiClient, surfaceId: string, root: TreeNode | undefined) {
  const surface = client.surface(surfaceId);
  const d: SurfaceDescription = { surfaceId, title: "", inputs: [], actions: [] };
  for (const n of walk(root)) {
    if (!d.title && n.type === "Text" && /^#+\s/.test(String(n.props.text))) {
      d.title = String(n.props.text).replace(/^#+\s+/, "");
    }
    const input = inputOf(n);
    if (input) d.inputs.push(input);
    const raw = surface?.componentsModel.get(n.id)?.properties as Record<string, unknown>;
    const action = actionOf(n, raw);
    if (action) d.actions.push(action);
  }
  return d;
}

/** What a surface asks for and offers, from its A2UI alone. */
export async function describeSurface(client: A2uiClient, surfaceId: string) {
  const surface = client.surface(surfaceId);
  if (!surface) return undefined;
  return withTree(surface, (root) => describeTree(client, surfaceId, root));
}

/** Whether a value satisfies an input's checks (the agent's own check before it writes). */
export function problemOf(input: AgentInput, value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") {
    return input.required ? `${input.label} is required` : undefined;
  }
  if (input.kind === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) return `${input.label}: not a number`;
    if (input.min !== undefined && value < input.min) return `${input.label} < ${input.min}`;
    if (input.max !== undefined && value > input.max) return `${input.label} > ${input.max}`;
  }
  if (input.maxLength !== undefined && String(value).length > input.maxLength) {
    return `${input.label} is too long`;
  }
  return undefined;
}

/** The agent's knowledge: an answer per input label (case-insensitive), or undefined. */
export type Answerer = (input: AgentInput, surface: SurfaceDescription) => unknown;

export const answerFrom =
  (facts: Record<string, unknown>): Answerer =>
  (input) => {
    const key = Object.keys(facts).find((k) => k.toLowerCase() === input.label.toLowerCase());
    return key === undefined ? undefined : facts[key];
  };

export interface AgentReport {
  surfaceId: string;
  title: string;
  wrote: Array<{ label: string; value: unknown; outcome: WriteOutcome }>;
  missing: string[];
  pressed?: string;
  outcome?: ActionOutcome;
  log: string[];
}

/** Finds a surface it can complete (writable inputs and a primary action), fills it, submits. */
export async function completeForm(
  client: A2uiClient,
  answer: Answerer,
  onLog: (line: string) => void = () => {},
): Promise<AgentReport | undefined> {
  for (const surfaceId of client.surfaceIds()) {
    const surface = client.surface(surfaceId);
    if (!surface) continue;
    const d = await describeSurface(client, surfaceId);
    if (!d?.inputs.length || !d.actions.some((a) => a.primary)) continue;
    const report: AgentReport = { surfaceId, title: d.title, wrote: [], missing: [], log: [] };
    const log = (l: string) => {
      report.log.push(l);
      onLog(l);
    };
    log(
      `surface ${surfaceId} "${d.title}": ${d.inputs.length} inputs, ${d.actions.length} actions`,
    );
    const writes: Array<Promise<void>> = [];
    for (const input of d.inputs) {
      const value = answer(input, d);
      const shown = input.value === "" || input.value == null ? undefined : input.value;
      const v = value ?? shown;
      const problem = problemOf(input, v);
      if (problem) {
        report.missing.push(problem);
        log(`cannot answer: ${problem}`);
        continue;
      }
      if (value === undefined || value === input.value) continue;
      log(`${input.label} := ${JSON.stringify(value)}`);
      writes.push(
        client.write(surfaceId, input.path, value).then((outcome) => {
          report.wrote.push({ label: input.label, value, outcome });
          if (!outcome.accepted) log(`refused ${input.label}: ${outcome.refusal}`);
        }),
      );
    }
    await Promise.all(writes);
    if (report.missing.length) {
      log("not submitting: required answers missing");
      return report;
    }
    const primary = d.actions.find((a) => a.primary) as AgentAction;
    await withTree(surface, async (root) => {
      for (const n of walk(root)) if (n.id === primary.componentId) await n.action?.();
    });
    report.pressed = primary.event;
    log(`pressed "${primary.label}" (${primary.event})`);
    report.outcome = await client.lastRun(surfaceId, primary.event);
    log(
      report.outcome?.status === "done"
        ? `accepted${report.outcome.removed ? " (the surface was replaced)" : ""}`
        : `refused: ${report.outcome?.error}`,
    );
    return report;
  }
  return undefined;
}
