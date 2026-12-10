// The A2UI surfaces generated for state data: a request's form from its answer schema, a view's
// blocks and actions. The paths they bind are the state views' data model (see the hitl module):
//   /request                    the envelope (read-only), with status, answeredBy and answeredAt
//   /draft/<property>           a draft per property of the answer schema (what inputs hold)
//   /decline/reason             a decline's reason
//   /answer                     the answer write (agents write it whole)
//   /blocks/<n>/text            a view's Markdown blocks
// Inputs per property: a string enum is a ChoicePicker (its value a list of one string), a boolean
// a CheckBox, a string or a number a TextField with the schema's checks.
import { bind, type FieldSchema, ui } from "@statewalker/shared-views";
import {
  type A2uiComponent,
  type AnswerProperty,
  type AnswerSchema,
  type InputRequest,
  pointer,
  type StateViewRecord,
  type Surfaces,
} from "../hitl/index.ts";

/** A draft's field schema: what the renderer's input holds. */
function draftSchema(property: AnswerProperty): FieldSchema {
  if (property.enum) return { type: "array", ...(property.title ? { title: property.title } : {}) };
  const { type, title, minimum, maximum, minLength, maxLength } = property;
  return {
    type,
    ...(title !== undefined ? { title } : {}),
    ...(minimum !== undefined ? { minimum } : {}),
    ...(maximum !== undefined ? { maximum } : {}),
    ...(minLength !== undefined ? { minLength } : {}),
    ...(maxLength !== undefined ? { maxLength } : {}),
  };
}

/** A value as the renderer's input of its property holds it. */
function toInput(property: AnswerProperty, value: unknown): unknown {
  if (property.enum) return value === undefined || value === null ? [] : [String(value)];
  if (property.type === "boolean") return value === true;
  return value === undefined || value === null ? "" : value;
}

/** An input's value as the answer's: a ChoicePicker's list as its item, a number input's text as
 * a number; an empty input is absent. */
function fromInput(property: AnswerProperty, raw: unknown): unknown {
  if (raw === undefined || raw === null) return undefined;
  if (property.enum) return Array.isArray(raw) ? raw[0] : raw === "" ? undefined : raw;
  if (property.type === "number" || property.type === "integer") {
    if (typeof raw === "number") return raw;
    if (typeof raw === "string" && raw.trim() !== "") {
      const n = Number(raw);
      return Number.isFinite(n) ? n : raw;
    }
    return undefined;
  }
  if (property.type === "boolean") return raw === true || raw === "true";
  return raw === "" ? undefined : raw;
}

function inputs(schema: AnswerSchema, labels: Record<string, string>) {
  const ids: string[] = [];
  const components: A2uiComponent[] = [];
  const required = new Set(schema.required ?? []);
  for (const [key, property] of Object.entries(schema.properties)) {
    const id = ui.id(`input_${key}`);
    const path = `/draft/${pointer(key)}`;
    const label = property.title ?? key;
    ids.push(id);
    if (property.enum) {
      const requiredCheck = {
        condition: { "@call": "required", args: { value: bind(path) } },
        message: `${label} is required`,
      };
      components.push({
        id,
        component: "ChoicePicker",
        label,
        variant: "mutuallyExclusive",
        options: property.enum.map((value) => ({ label: labels[value] ?? value, value })),
        value: bind(path),
        ...(required.has(key) ? { checks: [requiredCheck] } : {}),
      });
    } else if (property.type === "boolean") {
      components.push({ id, component: "CheckBox", label, value: bind(path) });
    } else {
      components.push(
        ui.textField(id, path, label, draftSchema(property), {
          required: required.has(key),
          ...(property.description ? { placeholder: property.description } : {}),
        }),
      );
    }
  }
  return { ids, components };
}

/** The generated form of a request: its message, display blocks, an input per property, a reason,
 * Submit and Decline, the outcome of a run, and its status once answered. */
function requestComponents(request: InputRequest): A2uiComponent[] {
  const labels = Object.fromEntries((request.options ?? []).map((o) => [o.value, o.label]));
  const form = inputs(request.schema, labels);
  const display = (request.display ?? []).map((_block, i) =>
    ui.text(`display_${i}`, bind(`/request/display/${i}/text`)),
  );
  return [
    ui.card("root", "body"),
    ui.column("body", [
      "heading",
      ...display.map((c) => c.id),
      ...form.ids,
      "reason",
      "buttons",
      "submitError",
      "declineError",
      "status",
    ]),
    ui.text("heading", `## ${request.message}`),
    ...display,
    ...form.components,
    ui.textField("reason", "/decline/reason", "Reason (when declining)", { type: "string" }),
    ui.row("buttons", ["submit", "decline"]),
    ...ui.button("submit", "Submit", "submit", { primary: true }),
    ...ui.button("decline", "Decline", "decline"),
    ui.notice("submitError", "/meta/actions/submit/error"),
    ui.notice("declineError", "/meta/actions/decline/error"),
    ui.text(
      "status",
      {
        "@call": "formatString",
        // A2UI's formatString placeholders, not a template literal.
        // biome-ignore lint/suspicious/noTemplateCurlyInString: an A2UI format string
        args: { value: "${/request/status} ${/request/answeredBy}" },
      },
      { variant: "caption" },
    ),
  ];
}

/** A view: its blocks, then a button per action. */
function viewComponents(record: StateViewRecord): A2uiComponent[] {
  const blocks = record.blocks.map((_b, i) => ui.text(`block_${i}`, bind(`/blocks/${i}/text`)));
  const buttons = Object.entries(record.actions ?? {}).flatMap(([name, a]) =>
    ui.button(`action_${name}`, a.label, name),
  );
  const buttonIds = Object.keys(record.actions ?? {}).map((name) => ui.id(`action_${name}`));
  return [
    ui.card("root", "body"),
    ui.column("body", [...blocks.map((b) => b.id), ...(buttonIds.length ? ["actions"] : [])]),
    ...blocks,
    ...(buttonIds.length ? [ui.row("actions", buttonIds)] : []),
    ...buttons,
  ];
}

/** The engine's generated surfaces. */
export const requestSurfaces: Surfaces = {
  request: requestComponents,
  view: viewComponents,
  draft: { schema: draftSchema, toInput, fromInput },
};
