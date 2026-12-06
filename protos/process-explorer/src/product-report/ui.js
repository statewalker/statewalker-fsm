// PROTOTYPE product-report UI handlers: the widgets each state shows while it is active. A widget is
// HTML rendered from the world; its controls carry data-act="intent" + data-intent (a function of
// intents.js) + data-args (JSON, the control's value appended), which the page routes to the
// mount's `intent`. A widget may also leave a `<div data-host="name" data-mount="id">` placeholder:
// the page fills it with the package's host of that name (report-editor.jsx), kept alive across
// re-renders. The page knows nothing else about them.

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const args = (...a) => esc(JSON.stringify(a));
const btn = (m, intent, label, a = [], cls = "") =>
  `<button class="${cls}" data-act="intent" data-mount="${m.id}" data-intent="${intent}" data-args="${args(...a)}">${label}</button>`;
const pill = (text, cls = "") => `<span class="pill ${cls}">${esc(text)}</span>`;
const docName = (w, id) => {
  const d = w.docset.find((x) => x.id === id);
  return d ? (d.title.split(" — ")[1] ?? d.title).replace(/\.(pdf|docx|xlsx)$/, "") : id;
};
const docChip = (w, id) =>
  `<span class="doc-chip" title="${esc(w.docset.find((x) => x.id === id)?.title)}">${esc(id)} · ${esc(docName(w, id))}</span>`;

const STATUS_CLS = {
  planned: "",
  searching: "busy",
  reading: "busy",
  extracting: "busy",
  checking: "busy",
  writing: "busy",
  filled: "ok",
  gap: "warn",
};

/** A control that shows a page (and quote) in the document viewer. */
const focusAttrs = (m, doc, page, quote) =>
  `data-act="intent" data-mount="${m.id}" data-intent="focus" data-args="${args(doc, page, quote)}"`;

/** Text with [n] turned into citation links that open the page in the viewer. */
function cited(text, facts, m) {
  return esc(text).replace(/\[(\d+)\]/g, (all, n) => {
    const c = facts[Number(n) - 1]?.cite;
    return c
      ? `<sup class="cite" ${focusAttrs(m, c[0], c[1], c[2])} title="${esc(`${c[0]} p.${c[1] + 1}: "${c[2]}"`)}">${n}</sup>`
      : all;
  });
}

function partBody(w, p, m) {
  const gaps = p.gaps.length
    ? `<div class="gaps">Unfilled: ${p.gaps.map((g) => pill(g, "warn")).join(" ")}${p.lookedIn.length ? ` · looked in ${p.lookedIn.map((d) => esc(d)).join(", ")}` : ""}</div>`
    : "";
  return `${p.text ? `<p class="prose">${cited(p.text, p.facts, m)}</p>` : ""}${gaps}`;
}

const WIDGETS = {
  examples: {
    title: "Example reports",
    render: (m, { w }) => `
      <table><tr><th>Example</th><th>Status</th><th>Sections</th></tr>
      ${w.examples.map((e) => `<tr class="${w.focus?.example === e.id ? "focused" : ""}"><td>${esc(e.title)}</td><td>${pill(e.status, e.status === "analysed" ? "ok" : "busy")}</td><td>${e.sections.map((s) => `<span class="mini" title="${esc(s.kind ?? "")}">${esc(s.heading)}</span>`).join(" ")}</td></tr>`).join("")}
      </table>
      ${w.structure.length ? `<h4>Common structure</h4><table><tr><th>Section</th><th>Headings used</th><th>In examples</th></tr>${w.structure.map((s) => `<tr><td>${esc(s.id)}</td><td>${s.variants.map(esc).join(" · ")}</td><td>${s.freq} of ${s.of}</td></tr>`).join("")}</table>` : ""}`,
  },
  example: {
    title: "Example being analysed",
    render: (m) => {
      const e = m.run.item;
      return `<div class="sub">${esc(e.title)} · ${pill(e.status)}</div>${
        e.sections.length
          ? e.sections
              .map(
                (s) =>
                  `<div class="sec"><b>${esc(s.heading)}</b> ${s.kind ? pill(s.kind, "ok") : pill("unclassified")}<pre>${esc(s.text)}</pre></div>`,
              )
              .join("")
          : `<pre>${esc(e.text || "…")}</pre>`
      }`;
    },
  },
  template: {
    title: "Report template",
    render: (m, { w }) => {
      const t = w.template;
      const issue = (id) => t.issues.find((i) => i.section === id);
      return `<div class="sub">Version ${t.version} ${t.approved ? pill("approved", "ok") : ""} ${t.issues.length ? pill(`${t.issues.length} issue(s)`, "warn") : ""}${t.notes.length ? ` · notes: ${t.notes.map(esc).join("; ")}` : ""}</div>
      <table><tr><th>Section</th><th>Kind</th><th>Phase</th><th>Guidance</th><th>Words</th></tr>
      ${t.sections.map((s) => `<tr class="${issue(s.id) ? "warn-row" : ""}"><td>${esc(s.heading)}${s.optional ? " <i>(optional)</i>" : ""}</td><td>${esc(s.kind)}</td><td>${esc(s.phase)}</td><td>${s.guidance ? esc(s.guidance) : '<span class="missing">missing</span>'}</td><td>${s.length}</td></tr>`).join("")}</table>`;
    },
  },
  "template-review": {
    title: "Review the template",
    stop: true,
    render: (m, { w }) => `
      ${w.template.issues.length ? `<div class="callout warn">The check will refuse: ${w.template.issues.map((i) => `${esc(i.section)} misses ${i.missing.join(", ")}`).join("; ")}.</div>` : ""}
      <table><tr><th>Heading</th><th>Guidance</th><th></th></tr>
      ${w.template.sections
        .map(
          (
            s,
          ) => `<tr><td><input data-act="intent" data-mount="${m.id}" data-intent="renameSection" data-args="${args(s.id)}" value="${esc(s.heading)}"></td>
        <td><input class="wide" data-act="intent" data-mount="${m.id}" data-intent="setGuidance" data-args="${args(s.id)}" value="${esc(s.guidance)}" placeholder="missing — the check will refuse"></td>
        <td>${btn(m, "dropSection", "Drop", [s.id], "ghost")}</td></tr>`,
        )
        .join("")}</table>
      <div class="actions"><input id="redraft-note-${m.id}" placeholder="Note for a redraft (optional)">${btn(m, "requestRedraft", "Redraft", [], "secondary")}${btn(m, "approveTemplate", "Approve template", [], "primary")}</div>`,
  },
  chat: {
    title: "Steer",
    render: (m, { w }) => `
      <div class="chat">${
        w.chat
          .filter((c) => c.stateKey === m.stateKey)
          .map((c) => `<div class="msg ${c.from}">${esc(c.text)}</div>`)
          .join("") ||
        '<div class="hint">Try: "drop a11y", "rename team to Adoption team", "look in FAQ for a11y", "revise risks: drop the migration claim".</div>'
      }</div>
      <form data-act="chat" data-mount="${m.id}" data-state="${m.stateKey}"><input name="text" placeholder="Message the process…" autocomplete="off"><button>Send</button></form>`,
  },
  docset: {
    title: "Docset",
    render: (m, { w }) => `
      <table><tr><th>Document</th><th>Product</th><th>Pages</th><th></th></tr>
      ${w.docset.map((d) => `<tr class="${w.focus?.doc === d.id ? "focused" : ""}"><td>${docChip(w, d.id)}</td><td>${esc(d.product ?? "")}</td><td>${d.pages.length}</td><td>${d.indexed ? pill("indexed", "ok") : pill("listed")}</td></tr>`).join("")}</table>
      ${
        w.product
          ? `<h4>Product vote</h4><div>${Object.entries(w.product.votes)
              .map(([k, v]) => `${pill(`${k}: ${v}`, k === w.product.name ? "ok" : "")}`)
              .join(
                " ",
              )} → <b>${esc(w.product.name)}</b> (${Math.round(w.product.share * 100)}%)</div>`
          : ""
      }
      ${w.requirements.some((r) => r.answer) ? `<h4>Requirements</h4>${w.requirements.map((r) => `<div>${esc(r.question)} <b>${esc(r.answer ?? "—")}</b> ${r.assumed ? pill("assumed", "warn") : r.answer ? pill("answered", "ok") : ""}</div>`).join("")}` : ""}`,
  },
  requirements: {
    title: "Requirements — grilling",
    stop: true,
    render: (m, { w }) => `
      ${w.requirements
        .map(
          (r) => `<div class="q"><div class="q-text">${esc(r.question)}</div>
          <div class="q-row"><input data-act="intent" data-mount="${m.id}" data-intent="answer" data-args="${args(r.id)}" value="${esc(r.answer ?? "")}" placeholder="${esc(r.suggested ?? "")}">
          ${r.answer ? pill(r.assumed ? "default accepted" : "answered", r.assumed ? "warn" : "ok") : btn(m, "acceptSuggestion", `Use “${esc(r.suggested)}”`, [r.id], "ghost")}</div></div>`,
        )
        .join("")}
      <div class="actions">${btn(m, "acceptAllSuggestions", "Accept all suggestions", [], "secondary")}${btn(m, "settleRequirements", "Continue", [], "primary")}</div>`,
  },
  toc: {
    title: "Table of contents",
    render: (m, { w }) => `
      ${w.toc
        .map(
          (
            p,
          ) => `<div class="part"><div class="part-head"><b>${esc(p.heading)}</b> ${pill(p.status, STATUS_CLS[p.status])}${p.attempts > 1 ? pill(`${p.attempts} attempts`, "warn") : ""}${p.hints.length ? pill(`hint: ${p.hints.join(", ")}`) : ""}
          <span class="srcs">${p.phase === "analysis" ? "<i>reads the other parts</i>" : p.sources.map((d) => docChip(w, d)).join(" ")}</span></div>${partBody(w, p, m)}</div>`,
        )
        .join("")}`,
  },
  "toc-confirm": {
    title: "Confirm the table of contents",
    stop: true,
    render: (m, { w }) => `
      ${w.toc
        .map(
          (
            p,
          ) => `<div class="part"><div class="part-head"><b>${esc(p.heading)}</b> ${btn(m, "dropPart", "Drop", [p.id], "ghost")}</div>
          ${p.phase === "analysis" ? "<i>Analysis part: reads the other parts.</i>" : w.docset.map((d) => `<label class="src ${p.sources.includes(d.id) ? "on" : ""}"><input type="checkbox" data-act="intent" data-mount="${m.id}" data-intent="toggleSource" data-args="${args(p.id, d.id)}" data-no-value ${p.sources.includes(d.id) ? "checked" : ""}> ${esc(d.id)} · ${esc(docName(w, d.id))}</label>`).join("")}</div>`,
        )
        .join("")}
      <div class="actions">${btn(m, "confirmToc", "Confirm TOC", [], "primary")}</div>`,
  },
  viewer: {
    title: "Document viewer",
    render: (m, { w }) => {
      const f = w.focus ?? {};
      const doc = w.docset.find((d) => d.id === f.doc) ?? w.docset[0];
      if (!doc) return '<div class="hint">No document read yet.</div>';
      const mark = (text, i) => {
        let html = esc(text);
        if (i === f.page && f.quote) {
          const q = esc(f.quote);
          html = html.includes(q)
            ? html.replace(q, `<mark>${q}</mark>`)
            : `${html}<div class="callout warn">Quote not on this page: “${q}”</div>`;
        }
        return html;
      };
      return `<div class="tabs">${w.docset.map((d) => `<button class="tab ${d === doc ? "on" : ""}" ${focusAttrs(m, d.id, 0, "")}>${esc(d.id)}</button>`).join("")}</div>
        <div class="sub">${esc(doc.title)}</div>
        ${doc.pages.map((t, i) => `<div class="page ${i === f.page && doc.id === f.doc ? "focused" : ""}"><span class="pno">p.${i + 1}</span>${mark(t, i)}</div>`).join("")}`;
    },
  },
  part: {
    title: "Part extraction",
    render: (m, { w }) => {
      const p = m.run.item;
      return `<div class="sub"><b>${esc(p.heading)}</b> ${pill(p.status, STATUS_CLS[p.status])} · attempt ${p.attempts} · looked in ${esc(p.lookedIn.join(", ") || "—")}</div>
        <h4>Passages</h4>${p.passages.map((x) => `<div class="page"><span class="pno">${x.doc ? `${esc(x.doc)} p.${x.page + 1}` : esc(x.part)}</span>${esc(x.text)}</div>`).join("") || '<div class="hint">None yet.</div>'}
        <h4>Facts</h4><table><tr><th>Field</th><th>Value</th><th>Quote</th><th></th></tr>${p.facts
          .map(
            (f) =>
              `<tr class="${f.verified === false ? "warn-row" : ""}"><td>${esc(f.field)}</td><td>${esc(f.value)}</td><td>${f.cite ? `<span class="cite" ${focusAttrs(m, f.cite[0], f.cite[1], f.cite[2])}>${esc(f.cite[2])}</span>` : "—"}</td><td>${f.verified === undefined ? "" : f.verified ? "✔" : "✖ not on page"}</td></tr>`,
          )
          .join("")}</table>
        ${p.gaps.length ? `<div class="gaps">Unfilled: ${p.gaps.map((g) => pill(g, "warn")).join(" ")}</div>` : ""}
        ${p.draft || p.text ? `<h4>Reformulation</h4><div class="before-after"><div><div class="label">Extracted</div><pre>${esc(p.draft)}</pre></div><div><div class="label">Written</div><p class="prose">${cited(p.text, p.facts, m) || "…"}</p></div></div>` : ""}`;
    },
  },
  gaps: {
    title: "Review gaps",
    stop: true,
    render: (m, { w }) => {
      const withGaps = w.toc.filter((p) => p.gaps.length);
      return `${withGaps
        .map(
          (
            p,
          ) => `<div class="part"><div class="part-head"><b>${esc(p.heading)}</b> ${p.gaps.map((g) => pill(g, "warn")).join(" ")}</div>
          <div class="q-row">Looked in ${esc(p.lookedIn.join(", ") || "nothing")}. Look in:
          <select data-act="intent" data-mount="${m.id}" data-intent="hint" data-args="${args(p.id)}"><option value="">—</option>${w.docset.map((d) => `<option value="${d.id}" ${p.hints.includes(d.id) ? "selected" : ""}>${esc(d.id)} · ${esc(docName(w, d.id))}</option>`).join("")}</select></div></div>`,
        )
        .join("")}
      <div class="actions">${btn(m, "acceptGaps", "Accept the gaps", [], "secondary")}${btn(m, "retryGaps", "Retry with hints", [], "primary")}</div>`;
    },
  },
  report: {
    title: "Report",
    render: (m, { w }) => {
      const r = w.report;
      if (!r) return '<div class="hint">Not assembled yet.</div>';
      // The document itself is drawn by the page's "reportEditor" host (Portable Text editor);
      // without that host (no browser) the placeholder stays empty and the findings still show.
      return `<div class="sub">Version ${r.version} · ${r.words} words${r.edits ? ` · ${r.edits} edit(s)` : ""} · ${w.findings.length} finding(s)</div>
        <div data-host="reportEditor" data-mount="${m.id}"></div>
        ${w.findings.length ? `<h4>Findings</h4>${w.findings.map((f) => `<div class="finding ${f.kind}">${pill(f.kind)} <b>${esc(w.toc.find((p) => p.id === f.part)?.heading ?? f.part)}</b> ${esc(f.text)}</div>`).join("")}` : ""}`;
    },
  },
  audit: {
    title: "Section audit",
    render: (m, { w }) => {
      const p = m.run.item;
      const f = w.findings.filter((x) => x.part === p.id);
      return `<div class="sub"><b>${esc(p.heading)}</b> · ${p.fields.length} required fields</div>${f.map((x) => `<div class="finding ${x.kind}">${pill(x.kind)} ${esc(x.text)}</div>`).join("") || '<div class="hint">No findings so far.</div>'}`;
    },
  },
  "report-review": {
    title: "Review the report",
    stop: true,
    render: (m, { w }) => `
      ${w.toc
        .map((p) => {
          const f = w.findings.filter((x) => x.part === p.id);
          return `<div class="part"><label><input type="checkbox" data-act="intent" data-mount="${m.id}" data-intent="markRevise" data-args="${args(p.id)}" data-checked-value="${esc(f[0]?.text ?? "Revise as discussed.")}" ${p.revise ? "checked" : ""}> <b>${esc(p.heading)}</b> — send back</label>${f.map((x) => `<div class="finding ${x.kind}">${pill(x.kind)} ${esc(x.text)}</div>`).join("")}</div>`;
        })
        .join("")}
      <div class="actions">${btn(m, "requestRevision", "Request revision", [], "secondary")}${btn(m, "approveReport", "Approve report", [], "primary")}</div>`,
  },
  delivered: {
    title: "Delivery",
    render: (m, { w }) =>
      w.delivered ? deliveredHtml(w) : '<div class="hint">Writing the file…</div>',
  },
};

function deliveredHtml(w) {
  const href = `data:text/markdown;charset=utf-8,${encodeURIComponent(w.delivered.markdown)}`;
  return `<div class="sub">${pill("delivered", "ok")} <a download="${esc(w.delivered.file)}" href="${href}">${esc(w.delivered.file)}</a> · ${w.delivered.bytes} bytes</div><pre class="md">${esc(w.delivered.markdown)}</pre>`;
}

/** One mounted widget per type: the UI layer calls this with the state's scope. */
const widget = (type) => (s) => ({
  title: WIDGETS[type].title,
  stop: WIDGETS[type].stop,
  render: (m) => WIDGETS[type].render(m, { w: s.world }),
});

/** UI handlers: state key → widgets shown while the state is active. Stage widgets stay up for the
 *  whole stage, step widgets only for the step. Sub-process roots get their worker's widget. */
export const ui = Object.fromEntries(
  Object.entries({
    ExamplesAnalysis: ["examples"],
    ExampleAnalysis: ["example"],
    TemplateGeneration: ["template"],
    ReviewTemplate: ["template-review", "chat"],
    DataAnalysis: ["docset"],
    Requirements: ["requirements", "chat"],
    MapSources: ["toc"],
    ConfirmToc: ["toc-confirm", "chat"],
    DataExtraction: ["toc", "viewer"],
    PartExtraction: ["part"],
    ReviewGaps: ["gaps", "chat"],
    ReportGeneration: ["report", "viewer"],
    SectionAudit: ["audit"],
    ReviewReport: ["report-review", "chat"],
    Deliver: ["delivered"],
  }).map(([key, types]) => [key, types.map(widget)]),
);

/** What the page shows once the run has ended (no state is active, so nothing is mounted). */
export function renderEnded(w) {
  if (!w.report)
    return [{ title: "Run ended", html: '<p class="hint">The report was not produced.</p>' }];
  // The final document in the (read-only) Portable Text editor, next to the document viewer its
  // citations open: a click shows the cited page with the quote highlighted.
  const m = { id: "ended" };
  return [
    {
      title: "Report",
      html: '<div data-host="reportEditor" data-mount="ended"></div>',
      className: "final",
    },
    { title: WIDGETS.viewer.title, html: WIDGETS.viewer.render(m, { w }), className: "sticky" },
  ];
}

/** A compact view of the world, for when the UI layer is off. */
export const describeWorld = (w) => ({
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
