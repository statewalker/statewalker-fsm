// The A2UI surfaces generated for state data: a request's form from its answer schema, a view's
// blocks and actions. The paths they bind are the state views' data model (see the hitl module):
//   /request                    the envelope (read-only), with status, answeredBy and answeredAt
//   /draft/<property>           a draft per property of the answer schema (what inputs hold)
//   /decline/reason             a decline's reason
//   /answer                     the answer write (agents write it whole)
//   /blocks/<n>/text            a view's Markdown blocks
// The inputs are webrun-views' schema form (`formFromSchema`): this module adds only the request's
// envelope around them, the view's blocks, and the engine's paths.

import {
  bind,
  formFromSchema,
  fromInput,
  inputSchema,
  toInput,
  ui,
} from "@statewalker/webrun-views";
import {
  type A2uiComponent,
  BLOCKS_PATH,
  type DisplayBlock,
  type InputRequest,
  REQUEST_PATHS,
  type StateViewRecord,
  SURFACE_ROOT,
  type Surfaces,
} from "../hitl/index.ts";

/** A request's inputs: webrun-views' schema form over its answer schema, bound to its draft. */
function inputs(request: InputRequest, labels: Record<string, string>) {
  return formFromSchema(request.schema, {
    path: REQUEST_PATHS.draft,
    labels,
    long: request.kind === "edit-document",
    ...(request.files ? { files: request.files } : {}),
  });
}

/** The generated form of a request: its message, display blocks, an input per property, a reason,
 * Submit and Decline, the outcome of a run, and its status once answered. */
function requestComponents(request: InputRequest): A2uiComponent[] {
  const labels = Object.fromEntries((request.options ?? []).map((o) => [o.value, o.label]));
  const form = inputs(request, labels);
  const display = blockComponents(request.display ?? [], REQUEST_PATHS.display, "display");
  const declinable = request.declinable !== false;
  return [
    ui.card(SURFACE_ROOT, "body"),
    ui.column("body", [
      "heading",
      ...display.ids,
      ...form.ids,
      ...(declinable ? ["reason"] : []),
      "buttons",
      "submitError",
      ...(declinable ? ["declineError"] : []),
      "status",
    ]),
    ui.text("heading", `## ${request.message}`),
    ...display.components,
    ...form.components,
    ...(declinable
      ? [
          ui.textField("reason", REQUEST_PATHS.declineReason, "Reason (when declining)", {
            type: "string",
          }),
          ...ui.button("decline", "Decline", "decline"),
          ui.notice("declineError", "/meta/actions/decline/error"),
        ]
      : []),
    ui.row("buttons", declinable ? ["submit", "decline"] : ["submit"]),
    ...ui.button("submit", "Submit", "submit", { primary: true }),
    ui.notice("submitError", "/meta/actions/submit/error"),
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
      const buttons = ui.callButton(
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
  draft: { schema: inputSchema, toInput, fromInput },
};
