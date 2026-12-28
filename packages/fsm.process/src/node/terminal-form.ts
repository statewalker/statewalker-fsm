// A request's form in a terminal (`fsm-process run --forms`): one prompt per property of its answer
// schema, in order; each typed line is checked against its property (type, enum, bounds) and the
// prompt repeats until it fits. An empty line takes the default, or leaves an optional property
// out. `:decline <reason>` at any prompt declines the request. A choice's options show by label,
// and its free text (`other`) is asked only when `other` was chosen. A files request needs
// uploads, which a terminal cannot give: it is left to the explorer or `answer`.
import type { AnswerProperty, AnswerWrite, InputRequest } from "../core/index.ts";

export type TerminalFormStep = { error: string } | { next: true } | { done: AnswerWrite };

export type TerminalForm = {
  /** The request's message, kind and shown content. */
  readonly intro: string;
  /** The prompt of the property asked now. */
  prompt(): string | undefined;
  /** Takes the line typed at the prompt. */
  input(line: string): TerminalFormStep;
};

const DECLINE = ":decline";
const OTHER = "other";

type Field = { name: string; property: AnswerProperty; required: boolean; fallback?: unknown };

const kindOf = (p: AnswerProperty) =>
  p.enum ? "" : p.type === "string" ? (p.format ?? "text") : p.type === "boolean" ? "y/n" : p.type;

function bounds(p: AnswerProperty): string {
  const out: string[] = [];
  if (p.minimum !== undefined) out.push(`≥ ${p.minimum}`);
  if (p.maximum !== undefined) out.push(`≤ ${p.maximum}`);
  return out.join(", ");
}

/** Parses a line as the property's value, or says why it does not fit. */
function parse(
  field: Field,
  line: string,
  labels: Map<string, string>,
): { value: unknown } | { error: string } {
  const p = field.property;
  if (p.enum) {
    const n = Number(line);
    const value = Number.isInteger(n) && n >= 1 && n <= p.enum.length ? p.enum[n - 1] : line;
    const byLabel = [...labels].find(([, label]) => label === line)?.[0];
    const found = p.enum.includes(value) ? value : byLabel;
    if (found === undefined) {
      return { error: `${field.name} is one of ${p.enum.join(", ")} (or its number)` };
    }
    return { value: found };
  }
  if (p.type === "boolean") {
    if (/^(y|yes|true)$/i.test(line)) return { value: true };
    if (/^(n|no|false)$/i.test(line)) return { value: false };
    return { error: `${field.name} is y or n` };
  }
  if (p.type === "number" || p.type === "integer") {
    const n = Number(line);
    if (!line || !Number.isFinite(n)) return { error: `${field.name} is a number` };
    if (p.type === "integer" && !Number.isInteger(n))
      return { error: `${field.name} is an integer` };
    if (p.minimum !== undefined && n < p.minimum)
      return { error: `${field.name} is at least ${p.minimum}` };
    if (p.maximum !== undefined && n > p.maximum)
      return { error: `${field.name} is at most ${p.maximum}` };
    return { value: n };
  }
  if (p.minLength !== undefined && line.length < p.minLength)
    return { error: `${field.name} has at least ${p.minLength} characters` };
  if (p.maxLength !== undefined && line.length > p.maxLength)
    return { error: `${field.name} has at most ${p.maxLength} characters` };
  return { value: line };
}

const shown = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));

/** The form of an open request, or why a terminal cannot answer it. */
export function terminalForm(request: InputRequest): TerminalForm | { unsupported: string } {
  if (request.kind === "files") {
    return { unsupported: "a files request needs uploads: answer it in the explorer" };
  }
  const required = new Set(request.schema.required ?? []);
  const fields: Field[] = Object.entries(request.schema.properties)
    .filter((entry): entry is [string, AnswerProperty] => entry[1].type !== "array")
    .map(([name, property]) => ({
      name,
      property,
      required: required.has(name),
      fallback: request.default?.[name] ?? property.default,
    }));
  const labels = new Map((request.options ?? []).map((o) => [o.value, o.label]));
  const isChoiceOther = (f: Field) => request.kind === "choice" && f.name === OTHER;

  const value: Record<string, unknown> = {};
  let at = 0;
  /** Skips the fields that do not apply (a choice's free text unless `other` was chosen). */
  const settle = () => {
    while (at < fields.length && isChoiceOther(fields[at]) && value.choice !== OTHER) at++;
  };
  settle();

  const lines = [`── ${request.message} (${request.kind})`];
  for (const block of request.display ?? []) {
    if (block.kind === "markdown") lines.push(block.text);
    else if (block.kind === "citation") lines.push(`“${block.quote ?? ""}” ${block.title}`);
    else if (block.kind === "file") lines.push(`[${block.label ?? block.path ?? block.uri}]`);
  }
  const declinable = request.declinable !== false;
  lines.push(
    `(an empty line takes the default${declinable ? `; ${DECLINE} <reason> declines` : ""})`,
  );

  return {
    intro: lines.join("\n"),
    prompt() {
      const field = fields[at];
      if (!field) return undefined;
      const p = field.property;
      const title = p.title ?? field.name;
      const hint = [
        kindOf(p),
        bounds(p),
        p.enum?.map((v, i) => `${i + 1}) ${labels.get(v) ?? v}`).join("  "),
        field.required ? "required" : "",
      ]
        .filter(Boolean)
        .join(", ");
      const fallback = field.fallback !== undefined ? ` [${shown(field.fallback)}]` : "";
      return `${title}${hint ? ` (${hint})` : ""}${fallback}: `;
    },
    input(raw) {
      const line = raw.trim();
      if (declinable && (line === DECLINE || line.startsWith(`${DECLINE} `))) {
        const reason = line.slice(DECLINE.length).trim() || "declined in the terminal";
        return { done: { action: "decline", reason } };
      }
      const field = fields[at];
      if (!field) return { done: { action: "accept", value } };
      if (!line) {
        if (field.fallback !== undefined) value[field.name] = field.fallback;
        else if (field.required) return { error: `${field.name} is required` };
      } else {
        const parsed = parse(field, line, labels);
        if ("error" in parsed) return parsed;
        value[field.name] = parsed.value;
      }
      at++;
      settle();
      return at < fields.length ? { next: true } : { done: { action: "accept", value } };
    },
  };
}
