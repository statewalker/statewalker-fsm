// The A2UI surfaces generated for state data: a request's form from its answer schema, a view's
// blocks and actions. The paths they bind are the state views' data model (see the hitl module):
//   /request                    the envelope (read-only), with status, answeredBy and answeredAt
//   /draft/<property>           a draft per property of the answer schema (what inputs hold)
//   /decline/reason             a decline's reason
//   /answer                     the answer write (agents write it whole)
//   /blocks/<n>/text            a view's Markdown blocks
// Inputs per property: a string enum is a ChoicePicker (its value a list of one string), a boolean
// a CheckBox, a string or a number a TextField with the schema's checks.

import { bind, type FieldSchema, ui } from "@statewalker/webrun-views";
import {
  type A2uiComponent,
  type AnswerSchema,
  BLOCKS_PATH,
  type DisplayBlock,
  type InputRequest,
  REQUEST_PATHS,
  type RequestProperty,
  requestDraftPath,
  type StateViewRecord,
  SURFACE_ROOT,
  type Surfaces,
} from "../hitl/index.ts";

/** A draft's field schema: what the renderer's input holds. */
function draftSchema(property: RequestProperty): FieldSchema {
  if (property.type === "array") {
    return { type: "array", ...(property.title ? { title: property.title } : {}) };
  }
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
function toInput(property: RequestProperty, value: unknown): unknown {
  if (property.type === "array") return Array.isArray(value) ? value : [];
  if (property.enum) return value === undefined || value === null ? [] : [String(value)];
  if (property.type === "boolean") return value === true;
  return value === undefined || value === null ? "" : value;
}

/** An input's value as the answer's: a ChoicePicker's list as its item, a number input's text as
 * a number; an empty input is absent. */
function fromInput(property: RequestProperty, raw: unknown): unknown {
  if (raw === undefined || raw === null) return undefined;
  if (property.type === "array") {
    // The staged uploads (`{upload, name, size, type}`, as uploadFile gave them): the answer names them.
    if (!Array.isArray(raw) || !raw.length) return undefined;
    return raw.map((f) =>
      typeof f === "string" ? { upload: f } : { upload: (f as { upload?: unknown })?.upload },
    );
  }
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

/** A button whose action is one of the profile's client functions (openFile, uploadFile). */
function callButton(buttonId: string, label: string, call: string, args: Record<string, unknown>) {
  const labelId = ui.id(`${ui.id(buttonId)}Label`);
  return [
    {
      id: ui.id(buttonId),
      component: "Button",
      child: labelId,
      action: { functionCall: { call, args } },
    },
    ui.text(labelId, label),
  ] as A2uiComponent[];
}

function inputs(request: InputRequest, labels: Record<string, string>) {
  const schema: AnswerSchema = request.schema;
  const ids: string[] = [];
  const components: A2uiComponent[] = [];
  const required = new Set(schema.required ?? []);
  for (const [key, property] of Object.entries(schema.properties)) {
    const id = ui.id(`input_${key}`);
    const path = requestDraftPath(key);
    const label = property.title ?? key;
    ids.push(id);
    if (property.type === "array") {
      // A files request: the renderer's uploadFile stages files and writes them to the draft.
      const limits = request.files ?? {};
      components.push(
        ...callButton(`input_${key}`, `Upload ${label.toLowerCase()}`, "uploadFile", {
          field: path,
          ...(limits.maxFiles !== undefined ? { maxFiles: limits.maxFiles } : {}),
          ...(limits.maxSize !== undefined ? { maxSize: limits.maxSize } : {}),
          ...(limits.accept ? { accept: limits.accept } : {}),
        }),
      );
    } else if (property.enum) {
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
          long: request.kind === "edit-document",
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
  const form = inputs(request, labels);
  const display = blockComponents(request.display ?? [], REQUEST_PATHS.display, "display");
  return [
    ui.card(SURFACE_ROOT, "body"),
    ui.column("body", [
      "heading",
      ...display.ids,
      ...form.ids,
      "reason",
      "buttons",
      "submitError",
      "declineError",
      "status",
    ]),
    ui.text("heading", `## ${request.message}`),
    ...display.components,
    ...form.components,
    ui.textField("reason", REQUEST_PATHS.declineReason, "Reason (when declining)", {
      type: "string",
    }),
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

/**
 * Display blocks: each one's text (its Markdown, or the plain text the state views give it), and
 * for a file block a button calling the profile's openFile on its reference.
 */
function blockComponents(blocks: DisplayBlock[], at: string, prefix: string) {
  const ids: string[] = [];
  const components: A2uiComponent[] = [];
  blocks.forEach((block, i) => {
    const text = ui.text(`${prefix === "block" ? "block" : prefix}_${i}`, bind(`${at}/${i}/text`));
    ids.push(text.id);
    components.push(text);
    if (block.kind === "file") {
      const buttons = callButton(
        `open${prefix === "block" ? "" : `_${prefix}`}_${i}`,
        "Open",
        "openFile",
        {
          uri: bind(`${at}/${i}/file/uri`),
        },
      );
      ids.push(buttons[0].id);
      components.push(...buttons);
    }
  });
  return { ids, components };
}

/** A view: its blocks, then a button per action. */
function viewComponents(record: StateViewRecord): A2uiComponent[] {
  const blocks = blockComponents(record.blocks, BLOCKS_PATH, "block");
  const buttons = Object.entries(record.actions ?? {}).flatMap(([name, a]) =>
    ui.button(`action_${name}`, a.label, name),
  );
  const buttonIds = Object.keys(record.actions ?? {}).map((name) => ui.id(`action_${name}`));
  return [
    ui.card(SURFACE_ROOT, "body"),
    ui.column("body", [...blocks.ids, ...(buttonIds.length ? ["actions"] : [])]),
    ...blocks.components,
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
