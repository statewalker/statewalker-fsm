// Scripted stand-ins for the agent states (prompts/): a deterministic layer that reads the house
// workbook and the product's documents with plain parsing and writes exactly the artifacts an agent
// would, so the whole process runs offline. Faults come through the run variable `faults` to
// drive the retry, question, audit and refinement paths in tests.

import type { Files, ProcessContext } from "../../../contract/context.ts";
import {
  type AuditResults,
  type Cell,
  type ColumnSpec,
  inputColumns,
  type Part,
  type Provenance,
  Q,
  type Question,
  type Ruling,
  readAnswers,
  readJsonOf,
  readPart,
  readTemplate,
  type ScalarSpec,
  type SummarySpec,
  slug,
  type TabSpec,
  type Template,
  tables,
} from "../lib/model.ts";
import { numbersIn, parseId } from "../lib/provenance.ts";

export type ScriptedFaults = {
  /** BuildTemplate copies the example product's name into the template on its first attempt. */
  badTemplateOnce?: boolean;
  /** FillTab writes a malformed part on its first attempt at each tab. */
  badTabOnce?: boolean;
  /** FillTab always writes a malformed part for this tab (it is passed over). */
  badTab?: string;
  /** FillTab misreads one figure of the release history (the auditor finds it). */
  wrongValue?: boolean;
  /** FillTab raises no question where the documents disagree. */
  noQuestions?: boolean;
  /** RuleFindings leaves the last exception without a ruling. */
  incompleteRulings?: boolean;
  /** Refine changes nothing. */
  refineDoesNothing?: boolean;
  /** Refine rewrites the parts without correcting them. */
  refineWrong?: boolean;
};

const faults = (ctx: ProcessContext) => (ctx.vars.faults ?? {}) as ScriptedFaults;

// ---- BuildTemplate ----

const isNumber = (s: string | undefined) => !!s && /^-?\d[\d,]*(\.\d+)?$/.test(s.trim());
const splitUnit = (header: string) => {
  const m = header.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  return m ? { label: m[1], unit: m[2] } : { label: header.trim(), unit: undefined };
};

export function templateFromWorkbook(markdown: string): Template {
  const title = markdown.match(/^#\s+(.+)$/m)?.[1] ?? "Analysis";
  const formulaLines = [...markdown.matchAll(/^-\s*(.+?)\s*=\s*(.+?)\s*$/gm)].map((m) => ({
    label: m[1],
    expr: m[2],
  }));
  const labelToKey = new Map<string, string>();
  const tabs: TabSpec[] = [];
  const all = tables(markdown);
  for (const tbl of all.filter((x) => !/^(summary|formulas)$/i.test(x.heading))) {
    const id = slug(tbl.heading);
    if (/^field$/i.test(tbl.header[0])) {
      const scalars: ScalarSpec[] = tbl.rows.map((r) => ({
        key: slug(r[0]),
        label: r[0],
        ...(r[2] ? { unit: r[2] } : {}),
        type: isNumber(r[1]) ? "number" : "text",
      }));
      for (const s of scalars) labelToKey.set(s.label.toLowerCase(), s.key);
      tabs.push({ id, title: tbl.heading, kind: "scalars", scalars });
    } else {
      const columns: ColumnSpec[] = tbl.header.map((h, i) => {
        const { label, unit } = splitUnit(h);
        return {
          key: slug(label),
          label,
          ...(unit ? { unit } : {}),
          type: isNumber(tbl.rows[0]?.[i]) ? "number" : "text",
        };
      });
      for (const c of columns) labelToKey.set(c.label.toLowerCase(), c.key);
      for (const c of columns) {
        const f = formulaLines.find((x) => x.label.toLowerCase() === c.label.toLowerCase());
        if (f) c.formula = toKeys(f.expr, labelToKey);
      }
      tabs.push({ id, title: tbl.heading, kind: "table", row: columns[0].key, columns });
    }
  }
  const summary: SummarySpec[] = (all.find((x) => /^summary$/i.test(x.heading))?.rows ?? []).map(
    (r) => ({
      key: slug(r[0]),
      label: r[0],
      tab: tabs.find((t) => t.title.toLowerCase() === r[1].toLowerCase())?.id ?? slug(r[1]),
      formula: toKeys(r[2], labelToKey),
      ...(r[3] ? { unit: r[3] } : {}),
    }),
  );
  return { name: title.replace(/\s+—.*$/, "").trim(), tabs, summary };
}

function toKeys(expr: string, labelToKey: Map<string, string>): string {
  let out = expr;
  for (const [label, key] of [...labelToKey].sort((a, b) => b[0].length - a[0].length))
    out = out.replace(
      new RegExp(`(?<![\\w-])${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`, "gi"),
      key,
    );
  return out;
}

export function BuildTemplate(ctx: ProcessContext) {
  const [example] = ctx.files.glob(Q.examples);
  const markdown = ctx.files.readText(example) ?? "";
  const t = templateFromWorkbook(markdown);
  if (faults(ctx).badTemplateOnce && ctx.attempt === 1)
    t.name = markdown.match(/^#\s+(.+)$/m)?.[1] ?? t.name;
  ctx.files.writeJson(Q.template, t);
  ctx.result = {
    ok: true,
    data: { status: "done", summary: `${t.tabs.length} tabs from ${example}` },
  };
}

// ---- reading the documents ----

type Found = { value: number | string; file: string; quote: string };

const markdownDocs = (files: Files) => files.glob(Q.documents).filter((f) => f.endsWith(".md"));
const cleanLine = (line: string) => line.replace(/^\s*(?:[-*]|#+)\s*/, "").trim();

/** The first figure a document prints after the label (or its first long word) on one line. */
export function findFigure(files: Files, label: string): Found | undefined {
  const words = label.toLowerCase().split(/\s+/);
  const needles = [label.toLowerCase(), ...(words[0].length >= 5 ? [words[0]] : [])];
  for (const needle of needles)
    for (const file of markdownDocs(files))
      for (const line of (files.readText(file) ?? "").split(/\r?\n/)) {
        const at = line.toLowerCase().indexOf(needle);
        if (at < 0) continue;
        const [n] = numbersIn(line.slice(at));
        if (n !== undefined) return { value: n, file, quote: cleanLine(line) };
      }
  return undefined;
}

function findName(files: Files): Found | undefined {
  for (const file of markdownDocs(files)) {
    const line = (files.readText(file) ?? "").split(/\r?\n/).find((l) => /^#\s/.test(l));
    const name = line?.match(/^#\s+(.+?)(?:,| —)/)?.[1];
    if (name && /product/i.test(name))
      return { value: name.trim(), file, quote: cleanLine(line ?? "") };
  }
  return undefined;
}

function csvTable(files: Files): { file: string; header: string[]; lines: string[] } | undefined {
  const file = files.glob(Q.documents).find((f) => f.endsWith(".csv"));
  const text = file ? files.readText(file) : undefined;
  if (!file || !text) return undefined;
  const [head, ...lines] = text.trim().split(/\r?\n/);
  return { file, header: head.split(",").map((h) => h.trim()), lines };
}

const csvColumn = (header: string[], key: string) =>
  header.findIndex((h) => h === key || h.startsWith(`${key}_`));
const searchedIn = (files: Files, label: string) =>
  `${files.glob(Q.documents).join(", ")}: no figure for "${label}"`;

// ---- FillTab ----

export function FillTab(ctx: ProcessContext) {
  const t = readTemplate(ctx.files) as Template;
  const tabId = String(ctx.vars.currentTab);
  const tab = t.tabs.find((x) => x.id === tabId) as TabSpec;
  const f = faults(ctx);
  if (f.badTab === tabId || (f.badTabOnce && ctx.attempt === 1)) {
    ctx.files.writeJson(Q.tab(tabId), { tab: tabId, rows: "not read yet" });
    ctx.result = { ok: true };
    return;
  }
  const part: Part = tab.kind === "scalars" ? fillScalars(ctx.files, tab) : fillTable(ctx, tab);
  ctx.files.writeJson(Q.tab(tabId), part);
  ctx.result = { ok: true, data: { status: "done", summary: `filled ${tabId}` } };
}

function fillScalars(files: Files, tab: TabSpec): Part {
  const scalars: Record<string, Cell> = {};
  for (const s of tab.scalars ?? []) {
    const found = s.type === "text" ? findName(files) : findFigure(files, s.label);
    scalars[s.key] = found
      ? { value: found.value, source: { file: found.file, quote: found.quote } }
      : { value: null, searched: searchedIn(files, s.label) };
  }
  return { tab: tab.id, scalars, questions: [] };
}

function fillTable(ctx: ProcessContext, tab: TabSpec): Part {
  const files = ctx.files;
  const csv = csvTable(files);
  const answers = readAnswers(files);
  const questions: Question[] = [];
  const rows: Record<string, Cell>[] = [];
  for (const line of csv?.lines ?? []) {
    const cells = line.split(",").map((c) => c.trim());
    const row: Record<string, Cell> = {};
    for (const c of inputColumns(tab)) {
      const i = csv ? csvColumn(csv.header, c.key) : -1;
      const raw = cells[i];
      row[c.key] =
        i < 0 || raw === undefined || raw === ""
          ? { value: null, searched: `${csv?.file}: no column for "${c.label}"` }
          : {
              value: c.type === "number" ? Number(raw) : raw,
              source: { file: csv?.file ?? "", quote: line },
            };
    }
    rows.push(row);
  }
  // Later figures in the reports: a conflict becomes a question, its answer picks the figure.
  for (const file of markdownDocs(files))
    for (const line of (files.readText(file) ?? "").split(/\r?\n/)) {
      const m = line.match(/(Product [IVX]+)'s open backlog stood at ([\d.,]+) million units/);
      const row = m && rows.find((r) => String(r[tab.row ?? ""]?.value ?? "").endsWith(m[1]));
      if (!m || !row || !("backlog" in row)) continue;
      const later = Number(m[2].replace(/,/g, ""));
      if (row.backlog.value === later) continue;
      const id = `backlog_${slug(String(row[tab.row ?? ""].value))}`;
      const date = line.match(/As of ([^,]+),/)?.[1] ?? "a later date";
      const answer = String(answers[id] ?? "");
      if (/^latest/i.test(answer))
        row.backlog = { value: later, source: { file, quote: cleanLine(line) } };
      else if (!answer && !faults(ctx).noQuestions)
        questions.push({
          id,
          question: `${csv?.file} prints Backlog ${row.backlog.value} for ${row[tab.row ?? ""].value}; ${file} prints ${later} as of ${date}. Which one goes in the table?`,
          options: [`latest (${date})`, "release history date"],
        });
    }
  if (faults(ctx).wrongValue && rows[1]?.shipped && typeof rows[1].shipped.value === "number")
    rows[1].shipped = { ...rows[1].shipped, value: rows[1].shipped.value - 9 } as Cell;
  return { tab: tab.id, rows, questions };
}

// ---- RuleFindings ----

export function RuleFindings(ctx: ProcessContext) {
  const prov = readJsonOf<Provenance>(ctx.files, Q.provenance);
  const csv = csvTable(ctx.files);
  const rulings: Ruling[] = [];
  for (const r of (prov?.results ?? []).filter((x) => x.verdict !== "match")) {
    const id = parseId(r.id);
    if (r.verdict === "mismatch" && r.file && r.quote) {
      const i = csv && r.file === csv.file && id ? csvColumn(csv.header, id.key) : -1;
      const printed = i >= 0 ? Number(r.quote.split(",")[i]) : numbersIn(r.quote)[0];
      rulings.push({
        id: r.id,
        ruling: "mismatch",
        value: printed,
        file: r.file,
        quote: r.quote,
        note: `the quote prints ${printed}, not ${r.value}`,
      });
      continue;
    }
    const label = r.label.replace(/^.* — /, "");
    const found = typeof r.value === "string" ? undefined : findFigure(ctx.files, label);
    rulings.push(
      found
        ? {
            id: r.id,
            ruling: "missed",
            value: found.value,
            file: found.file,
            quote: found.quote,
            note: `${found.file} prints it`,
          }
        : { id: r.id, ruling: "absent_in_source", note: searchedIn(ctx.files, label) },
    );
  }
  if (faults(ctx).incompleteRulings) rulings.pop();
  const results: AuditResults = { rulings };
  ctx.files.writeJson(Q.audit, results);
  ctx.result = { ok: true, data: { status: "done", summary: `${rulings.length} ruling(s)` } };
}

// ---- Refine ----

export function Refine(ctx: ProcessContext) {
  const audit = readJsonOf<AuditResults>(ctx.files, Q.audit);
  const t = readTemplate(ctx.files) as Template;
  const f = faults(ctx);
  if (f.refineDoesNothing) {
    ctx.result = { ok: true, data: { status: "blocked", summary: "nothing corrected" } };
    return;
  }
  const parts = new Map<string, Part>();
  for (const r of audit?.rulings ?? []) {
    if (r.ruling !== "mismatch" && r.ruling !== "missed") continue;
    const id = parseId(r.id);
    if (!id) continue;
    const part = parts.get(id.tab) ?? readPart(ctx.files, id.tab);
    if (!part) continue;
    parts.set(id.tab, part);
    if (f.refineWrong || r.value === undefined || !r.file || !r.quote) continue;
    const cell: Cell = {
      value: r.value,
      source: { file: r.file, quote: r.quote },
      note: `corrected from the audit: ${r.note ?? r.ruling}`,
    };
    const tab = t.tabs.find((x) => x.id === id.tab);
    if (id.row === undefined) part.scalars = { ...part.scalars, [id.key]: cell };
    else {
      const row = part.rows?.find((x) => String(x[tab?.row ?? ""]?.value) === id.row);
      if (row) row[id.key] = cell;
    }
  }
  for (const [tab, part] of parts) ctx.files.writeJson(Q.tab(tab), part);
  ctx.result = {
    ok: true,
    data: { status: "done", summary: `corrected ${[...parts.keys()].join(", ") || "nothing"}` },
  };
}
