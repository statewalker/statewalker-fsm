// PROTOTYPE product-report widgets: what each state shows while it is active, as A2UI component trees
// built from the world. No React, no HTML: a widget only names catalog components, so the same
// widget can be streamed to any A2UI renderer. A control's action is `intent(name, ...args)`;
// the explorer routes it to the mount's intent, appending the control's value (a typed text, a
// chosen option, a citation's [doc, page, quote]).

import type { UiNode } from "@/a2ui/protocol";
import { action, type Tone, ui } from "@/a2ui/ui";
import type { Layout, WidgetContext, WidgetDef } from "@/core/engine/types";
import { citedBlock } from "../portable-text";
import type { Example, Fact, Finding, Part, World } from "../world";

const intent = (name: string, ...args: unknown[]) => action("intent", { intent: name, args });

const docName = (w: World, id: string) => {
  const d = w.docset.find((x) => x.id === id);
  return d ? (d.title.split(" — ")[1] ?? d.title).replace(/\.(pdf|docx|xlsx)$/, "") : id;
};
const docBadge = (w: World, id: string) =>
  ui.badge(`${id} · ${docName(w, id)}`, "outline", {
    tooltip: w.docset.find((x) => x.id === id)?.title,
  });

const STATUS_TONE: Record<string, Tone> = {
  planned: "neutral",
  searching: "busy",
  reading: "busy",
  extracting: "busy",
  checking: "busy",
  writing: "busy",
  filled: "good",
  gap: "warn",
};

/** Text with [n] markers as a cited paragraph: a click on a clause opens its page in the viewer. */
const cited = (id: string, text: string, facts: Fact[]) =>
  ui.document(
    [
      citedBlock(
        id,
        text,
        facts.map((f) => f.cite),
      ),
    ],
    { action: intent("focus") },
  );

const gapsRow = (p: Part) =>
  p.gaps.length > 0 &&
  ui.row(
    [
      ui.text("Unfilled:", "muted"),
      ...p.gaps.map((g: string) => ui.badge(g, "warn")),
      p.lookedIn.length > 0 && ui.text(`looked in ${p.lookedIn.join(", ")}`, "muted"),
    ],
    {
      wrap: true,
      gap: "xs",
    },
  );

const partBody = (p: Part): UiNode[] =>
  [p.text ? cited(`toc-${p.id}`, p.text, p.facts) : undefined, gapsRow(p) || undefined].filter(
    Boolean,
  ) as UiNode[];

const actions = (...children: Array<UiNode | false>) =>
  ui.row(children, { align: "end", gap: "sm", wrap: true });

/** The engine's widget context, with this package's world. */
type Ctx = Omit<WidgetContext, "world"> & { world: World };
type Render = (ctx: Ctx) => UiNode;
const widget = (title: string, render: Render, stop = false): WidgetDef => ({
  title,
  stop,
  render,
});
/** A tool next to the main view (a review stop, the chat, the document viewer): the side panel. */
const side = (w: WidgetDef): WidgetDef => ({ ...w, panel: "side" });

const W = {
  examples: widget("Example reports", ({ world: w }) =>
    ui.column([
      ui.table(
        ["Example", "Status", "Sections"],
        w.examples.map((e) => ({
          tone: w.focus?.example === e.id ? "focus" : undefined,
          cells: [
            e.title,
            ui.badge(e.status, e.status === "analysed" ? "good" : "busy"),
            ui.row(
              e.sections.map((s) => ui.badge(s.heading, "outline", { tooltip: s.kind })),
              { wrap: true, gap: "xs" },
            ),
          ],
        })),
      ),
      w.structure.length > 0 && ui.text("Common structure", "label"),
      w.structure.length > 0 &&
        ui.table(
          ["Section", "Headings used", "In examples"],
          w.structure.map((s) => ({
            cells: [s.id, s.variants.join(" · "), `${s.freq} of ${s.of}`],
          })),
        ),
    ]),
  ),

  example: widget("Example being analysed", ({ item }) => {
    const e = item as Example;
    return ui.column([
      ui.row([ui.text(e.title, "strong"), ui.badge(e.status)], { gap: "sm" }),
      ...(e.sections.length
        ? e.sections.map((s) =>
            ui.column(
              [
                ui.row(
                  [
                    ui.text(s.heading, "strong"),
                    ui.badge(s.kind ?? "unclassified", s.kind ? "good" : "neutral"),
                  ],
                  { gap: "sm" },
                ),
                ui.code(s.text),
              ],
              { gap: "xs" },
            ),
          )
        : [ui.code(e.text || "…")]),
    ]);
  }),

  template: widget("Report template", ({ world: w }) => {
    const t = w.template;
    const issue = (id: string) => t.issues.find((i) => i.section === id);
    return ui.column([
      ui.row(
        [
          ui.text(`Version ${t.version}`, "muted"),
          t.approved && ui.badge("approved", "good"),
          t.issues.length > 0 && ui.badge(`${t.issues.length} issue(s)`, "warn"),
          t.notes.length > 0 && ui.text(`notes: ${t.notes.join("; ")}`, "muted"),
        ],
        { gap: "sm", wrap: true },
      ),
      ui.table(
        ["Section", "Kind", "Phase", "Guidance", "Words"],
        t.sections.map((s) => ({
          tone: issue(s.id) ? "warn" : undefined,
          cells: [
            `${s.heading}${s.optional ? " (optional)" : ""}`,
            s.kind,
            s.phase,
            s.guidance ? ui.text(s.guidance, "small") : ui.badge("missing", "bad"),
            String(s.length),
          ],
        })),
      ),
    ]);
  }),

  templateReview: widget(
    "Review the template",
    ({ world: w, bind }) =>
      ui.column([
        w.template.issues.length > 0 &&
          ui.alert(
            `The check will refuse: ${w.template.issues.map((i) => `${i.section} misses ${i.missing.join(", ")}`).join("; ")}.`,
            "warn",
          ),
        ui.table(
          ["Heading", "Guidance", ""],
          w.template.sections.map((s) => ({
            cells: [
              ui.textField({ value: s.heading, action: intent("renameSection", s.id) }),
              ui.textField({
                value: s.guidance,
                placeholder: "missing — the check will refuse",
                action: intent("setGuidance", s.id),
              }),
              ui.button("Drop", intent("dropSection", s.id), { variant: "ghost", size: "sm" }),
            ],
          })),
        ),
        actions(
          ui.textField({ value: bind("note"), placeholder: "Note for a redraft (optional)" }),
          ui.button(
            "Redraft",
            action("intent", { intent: "requestRedraft", args: [], value: bind("note") }),
            { variant: "secondary" },
          ),
          ui.button("Approve template", intent("approveTemplate")),
        ),
      ]),
    true,
  ),

  chat: widget("Steer", ({ world: w, stateKey, bind }) => {
    const send = action("intent", {
      intent: "steer",
      args: [stateKey],
      value: bind("text"),
      clear: bind("text").path,
    });
    const msgs = w.chat.filter((c) => c.stateKey === stateKey);
    return ui.column([
      msgs.length
        ? ui.column(
            msgs.map((c) =>
              ui.row(
                [
                  ui.badge(
                    c.from === "user" ? "you" : "process",
                    c.from === "user" ? "accent" : "neutral",
                  ),
                  ui.text(c.text),
                ],
                { gap: "sm" },
              ),
            ),
            { gap: "xs" },
          )
        : ui.text(
            'Try: "drop a11y", "rename team to Adoption team", "look in FAQ for a11y", "revise risks: drop the migration claim".',
            "muted",
          ),
      ui.row(
        [
          ui.textField({ value: bind("text"), placeholder: "Message the process…", submit: send }),
          ui.button("Send", send, { variant: "secondary" }),
        ],
        { gap: "sm" },
      ),
    ]);
  }),

  docset: widget("Docset", ({ world: w }) =>
    ui.column([
      ui.table(
        ["Document", "Product", "Pages", ""],
        w.docset.map((d) => ({
          tone: w.focus?.doc === d.id ? "focus" : undefined,
          cells: [
            docBadge(w, d.id),
            d.product ?? "",
            String(d.pages.length),
            ui.badge(d.indexed ? "indexed" : "listed", d.indexed ? "good" : "neutral"),
          ],
        })),
      ),
      w.product && ui.text("Product vote", "label"),
      w.product &&
        ui.row(
          [
            ...Object.entries(w.product.votes).map(([k, v]) =>
              ui.badge(`${k}: ${v}`, k === w.product?.name ? "good" : "neutral"),
            ),
            ui.text(`→ ${w.product.name} (${Math.round(w.product.share * 100)}%)`, "strong"),
          ],
          { gap: "xs", wrap: true },
        ),
      w.requirements.some((r) => r.answer) && ui.text("Requirements", "label"),
      ...(w.requirements.some((r) => r.answer)
        ? w.requirements.map((r) =>
            ui.row(
              [
                ui.text(r.question, "muted"),
                ui.text(r.answer ?? "—", "strong"),
                r.assumed
                  ? ui.badge("assumed", "warn")
                  : r.answer
                    ? ui.badge("answered", "good")
                    : false,
              ],
              {
                gap: "sm",
                wrap: true,
              },
            ),
          )
        : []),
    ]),
  ),

  requirements: widget(
    "Requirements — grilling",
    ({ world: w }) =>
      ui.column([
        ...w.requirements.map((r) =>
          ui.column(
            [
              ui.text(r.question, "strong"),
              ui.row(
                [
                  ui.textField({
                    value: r.answer ?? "",
                    placeholder: r.suggested ?? "",
                    action: intent("answer", r.id),
                  }),
                  r.answer
                    ? ui.badge(
                        r.assumed ? "default accepted" : "answered",
                        r.assumed ? "warn" : "good",
                      )
                    : ui.button(`Use “${r.suggested}”`, intent("acceptSuggestion", r.id), {
                        variant: "ghost",
                        size: "sm",
                      }),
                ],
                { gap: "sm", align: "center" },
              ),
            ],
            { gap: "xs" },
          ),
        ),
        actions(
          ui.button("Accept all suggestions", intent("acceptAllSuggestions"), {
            variant: "secondary",
          }),
          ui.button("Continue", intent("settleRequirements")),
        ),
      ]),
    true,
  ),

  toc: widget("Table of contents", ({ world: w }) =>
    ui.column(
      w.toc.map((p) =>
        ui.column(
          [
            ui.row(
              [
                ui.text(p.heading, "strong"),
                ui.badge(p.status, STATUS_TONE[p.status]),
                p.attempts > 1 && ui.badge(`${p.attempts} attempts`, "warn"),
                p.hints.length > 0 && ui.badge(`hint: ${p.hints.join(", ")}`, "user"),
                ...(p.phase === "analysis"
                  ? [ui.text("reads the other parts", "muted")]
                  : p.sources.map((d: string) => docBadge(w, d))),
              ],
              { gap: "xs", wrap: true },
            ),
            ...partBody(p),
          ],
          { gap: "xs", id: `toc-${p.id}` },
        ),
      ),
    ),
  ),

  tocConfirm: widget(
    "Confirm the table of contents",
    ({ world: w }) =>
      ui.column([
        ...w.toc.map((p) =>
          ui.column(
            [
              ui.row(
                [
                  ui.text(p.heading, "strong"),
                  ui.button("Drop", intent("dropPart", p.id), { variant: "ghost", size: "sm" }),
                ],
                { gap: "sm", align: "center" },
              ),
              p.phase === "analysis"
                ? ui.text("Analysis part: reads the other parts.", "muted")
                : ui.row(
                    w.docset.map((d) =>
                      ui.checkbox(
                        `${d.id} · ${docName(w, d.id)}`,
                        p.sources.includes(d.id),
                        intent("toggleSource", p.id, d.id),
                      ),
                    ),
                    { gap: "md", wrap: true },
                  ),
            ],
            { gap: "xs", id: `tocc-${p.id}` },
          ),
        ),
        actions(ui.button("Confirm TOC", intent("confirmToc"))),
      ]),
    true,
  ),

  viewer: widget("Document viewer", ({ world: w }) => viewer(w)),

  part: widget("Part extraction", ({ item }) => {
    const p = item as Part;
    return ui.column([
      ui.row(
        [
          ui.text(p.heading, "strong"),
          ui.badge(p.status, STATUS_TONE[p.status]),
          ui.text(`attempt ${p.attempts} · looked in ${p.lookedIn.join(", ") || "—"}`, "muted"),
        ],
        {
          gap: "sm",
          wrap: true,
        },
      ),
      ui.text("Passages", "label"),
      ...(p.passages.length
        ? p.passages.map((x) =>
            ui.row(
              [
                ui.badge(x.doc ? `${x.doc} p.${x.page! + 1}` : x.part!, "outline"),
                ui.text(x.text, "small"),
              ],
              { gap: "sm" },
            ),
          )
        : [ui.text("None yet.", "muted")]),
      ui.text("Facts", "label"),
      ui.table(
        ["Field", "Value", "Quote", ""],
        p.facts.map((f) => ({
          tone: f.verified === false ? "warn" : undefined,
          cells: [
            f.field,
            String(f.value),
            f.cite
              ? ui.text(f.cite[2], "small", {
                  action: action("intent", { intent: "focus", args: f.cite }),
                })
              : "—",
            f.verified === undefined
              ? ""
              : f.verified
                ? ui.badge("on page", "good")
                : ui.badge("not on page", "bad"),
          ],
        })),
      ),
      gapsRow(p),
      (p.draft || p.text) && ui.text("Reformulation", "label"),
      (p.draft || p.text) &&
        ui.tabs([
          {
            value: "written",
            label: "Written",
            child: p.text ? cited(`part-${p.id}`, p.text, p.facts) : ui.text("…", "muted"),
          },
          { value: "extracted", label: "Extracted", child: ui.code(p.draft || "…") },
        ]),
    ]);
  }),

  gaps: widget(
    "Review gaps",
    ({ world: w }) =>
      ui.column([
        ...w.toc
          .filter((p) => p.gaps.length)
          .map((p) =>
            ui.column(
              [
                ui.row(
                  [ui.text(p.heading, "strong"), ...p.gaps.map((g: string) => ui.badge(g, "warn"))],
                  { gap: "xs", wrap: true },
                ),
                ui.row(
                  [
                    ui.text(`Looked in ${p.lookedIn.join(", ") || "nothing"}. Look in:`, "muted"),
                    ui.select(
                      p.hints[0] ?? "",
                      w.docset.map((d) => ({
                        value: d.id,
                        label: `${d.id} · ${docName(w, d.id)}`,
                      })),
                      intent("hint", p.id),
                      { placeholder: "—" },
                    ),
                  ],
                  { gap: "sm", align: "center", wrap: true },
                ),
              ],
              { gap: "xs", id: `gap-${p.id}` },
            ),
          ),
        actions(
          ui.button("Accept the gaps", intent("acceptGaps"), { variant: "secondary" }),
          ui.button("Retry with hints", intent("retryGaps")),
        ),
      ]),
    true,
  ),

  report: widget("Report", ({ world: w, active }) => {
    const r = w.report;
    if (!r) return ui.text("Not assembled yet.", "muted");
    return ui.column([
      ui.text(
        `Version ${r.version} · ${r.words} words${r.edits ? ` · ${r.edits} edit(s)` : ""} · ${w.findings.length} finding(s)`,
        "muted",
      ),
      reportTabs(w, active("ReviewReport")),
      w.findings.length > 0 && ui.text("Findings", "label"),
      ...w.findings.map((f) => finding(f, w.toc.find((p) => p.id === f.part)?.heading ?? f.part)),
    ]);
  }),

  audit: widget("Section audit", ({ world: w, item }) => {
    const p = item as Part;
    const f = w.findings.filter((x) => x.part === p.id);
    return ui.column([
      ui.text(`${p.heading} · ${p.fields.length} required fields`, "strong"),
      ...(f.length ? f.map((x) => finding(x)) : [ui.text("No findings so far.", "muted")]),
    ]);
  }),

  reportReview: widget(
    "Review the report",
    ({ world: w }) =>
      ui.column([
        ...w.toc.map((p) => {
          const f = w.findings.filter((x) => x.part === p.id);
          const note = f[0]?.text ?? "Revise as discussed.";
          return ui.column(
            [
              ui.checkbox(
                `${p.heading} — send back`,
                Boolean(p.revise),
                intent("markRevise", p.id, p.revise ? "" : note),
              ),
              ...f.map((x) => finding(x)),
            ],
            {
              gap: "xs",
              id: `rev-${p.id}`,
            },
          );
        }),
        actions(
          ui.button("Request revision", intent("requestRevision"), { variant: "secondary" }),
          ui.button("Approve report", intent("approveReport")),
        ),
      ]),
    true,
  ),

  delivered: widget("Delivery", ({ world: w }) =>
    w.delivered ? delivered(w) : ui.text("Writing the file…", "muted"),
  ),
};

function finding(f: Finding, part?: string) {
  return ui.row(
    [
      ui.badge(f.kind, f.kind === "unsupported" ? "bad" : "warn"),
      part ? ui.text(part, "strong") : false,
      ui.text(f.text, "small"),
    ],
    { gap: "sm" },
  );
}

/** Only called once the report exists. Editable at the Review report stop: edits go to `editReport`. */
function reportTabs(w: World, editable = false) {
  const report = w.report!;
  const edit = editable ? { edit: intent("editReport"), revision: report.version } : {};
  return ui.tabs([
    {
      value: "document",
      label: "Document",
      child: ui.document(report.blocks, { action: intent("focus"), ...edit }),
    },
    {
      value: "structure",
      label: "Portable Text",
      child: ui.code(JSON.stringify(report.blocks, null, 1), { maxHeight: 420 }),
    },
  ]);
}

function viewer(w: World) {
  const f = w.focus ?? {};
  const doc = w.docset.find((d) => d.id === f.doc) ?? w.docset[0];
  if (!doc) return ui.text("No document read yet.", "muted");
  return ui.column([
    ui.toggleGroup(
      "single",
      doc.id,
      w.docset.map((d) => ({ value: d.id, label: d.id, tooltip: d.title })),
      intent("focus"),
    ),
    ui.text(doc.title, "muted"),
    ...doc.pages.map((t: string, i: number) => {
      const here = i === f.page && doc.id === f.doc;
      const quoteMissing = here && f.quote && !t.includes(f.quote);
      return ui.column(
        [
          ui.row(
            [
              ui.badge(`p.${i + 1}`, here ? "accent" : "outline"),
              ui.text(t, "small", { highlight: here ? f.quote : undefined }),
            ],
            { gap: "sm" },
          ),
          quoteMissing && ui.alert(`Quote not on this page: “${f.quote}”`, "warn"),
        ],
        { gap: "xs", id: `page-${doc.id}-${i}` },
      );
    }),
  ]);
}

/** Only called once the report is delivered. */
function delivered(w: World) {
  const d = w.delivered!;
  return ui.column([
    ui.row(
      [
        ui.badge("delivered", "good"),
        ui.download(d.file, d.file, d.markdown, "text/markdown"),
        ui.text(`${d.bytes} bytes`, "muted"),
      ],
      {
        gap: "sm",
        align: "center",
      },
    ),
    ui.code(d.markdown, { maxHeight: 420 }),
  ]);
}

/** UI handlers: state key → widgets shown while the state is active. Stage widgets stay up for the
 *  whole stage, step widgets only for the step. Sub-process roots get their worker's widget. */
export const widgets: Record<string, WidgetDef[]> = {
  ExamplesAnalysis: [W.examples],
  ExampleAnalysis: [W.example],
  TemplateGeneration: [W.template],
  ReviewTemplate: [side(W.templateReview), side(W.chat)],
  DataAnalysis: [W.docset],
  Requirements: [W.requirements, side(W.chat)],
  MapSources: [W.toc],
  ConfirmToc: [side(W.tocConfirm), side(W.chat)],
  DataExtraction: [W.toc, side(W.viewer)],
  PartExtraction: [W.part],
  ReviewGaps: [side(W.gaps), side(W.chat)],
  ReportGeneration: [W.report, side(W.viewer)],
  SectionAudit: [W.audit],
  ReviewReport: [side(W.reportReview), side(W.chat)],
  Deliver: [W.delivered],
};

/** What the page shows once the run has ended: the final report next to the viewer its citations open. */
export function endedWidgets(w: World): WidgetDef[] {
  if (!w.report)
    return [widget("Run ended", () => ui.text("The report was not produced.", "muted"))];
  return [widget("Report", () => reportTabs(w)), side(W.viewer)];
}

/**
 * The workspace layout, a UI handler of the root state, so it holds in every state and after the
 * end: the main view (template, TOC, report, …) on the left, its tools in a side panel. A stage or
 * step can override it with its own entry here.
 */
export const layouts: Record<string, Layout> = {
  ProductReport: ({ main = [], side = [] }) =>
    main.length && side.length
      ? ui.split(main, side)
      : ui.column([...main, ...side], { gap: "md" }),
};

/** A compact view of the world, for when the UI layer is off. */
export const describeWorld = (w: World) => ({
  examples: w.examples.length,
  template: w.template.sections.length,
  docset: w.docset.length,
  product: w.product?.name,
  toc: w.toc.map(
    (p) => `${p.id}: ${p.status}${p.gaps.length ? ` (gaps: ${p.gaps.join(", ")})` : ""}`,
  ),
  findings: w.findings.length,
  delivered: w.delivered?.file,
});
