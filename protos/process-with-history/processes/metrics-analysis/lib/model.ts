// The metrics-analysis artifacts: paths, shapes, and the checks the triggers and tools share.
// No engine import: only the contract's types.

import type { Changes, Files, ProcessContext, TriggerEvent } from "../../../contract/context.ts";
import { identifiers, parseExpr } from "./expr.ts";

export const Q = {
  template: ".qa/template/template.json",
  examples: ".qa/examples/*.md",
  documents: "documents/*",
  documentsDir: "documents",
  tabsDir: ".qa/tabs",
  tabs: ".qa/tabs/*.json",
  tab: (id: string) => `.qa/tabs/${id}.json`,
  answers: ".qa/answers.json",
  data: ".qa/data.json",
  table: ".qa/table.md",
  fill: ".qa/fill.json",
  provenance: ".qa/provenance.json",
  audit: ".qa/audit.results.json",
  handover: ".qa/handover.md",
  failure: ".qa/failure.md",
} as const;

export const MAX_TAB_ATTEMPTS = 3;
export const MAX_RULING_ATTEMPTS = 3;
export const MAX_QUESTION_ROUNDS = 3;

// ---- template ----

export type ValueType = "number" | "text";
export type ScalarSpec = { key: string; label: string; unit?: string; type: ValueType };
export type ColumnSpec = {
  key: string;
  label: string;
  unit?: string;
  type: ValueType;
  formula?: string;
};
export type TabSpec = {
  id: string;
  title: string;
  kind: "scalars" | "table";
  row?: string;
  scalars?: ScalarSpec[];
  columns?: ColumnSpec[];
};
export type SummarySpec = {
  key: string;
  label: string;
  tab: string;
  formula: string;
  unit?: string;
};
export type Template = { name: string; tabs: TabSpec[]; summary?: SummarySpec[] };

export function isParseError(value: unknown): value is { __error: string } {
  return typeof value === "object" && value !== null && "__error" in value;
}

export function readTemplate(files: Files): Template | undefined {
  const t = files.readJson<Template>(Q.template);
  return t && !isParseError(t) && !validateTemplate(t).length ? t : undefined;
}

const KEY = /^[a-z][a-z0-9_]*$/;

export function validateTemplate(t: Template): string[] {
  const p: string[] = [];
  if (!t || typeof t !== "object") return ["template.json is not an object"];
  if (typeof t.name !== "string" || !t.name.trim()) p.push("name is missing");
  if (!Array.isArray(t.tabs) || !t.tabs.length) return [...p, "tabs is missing or empty"];
  const ids = new Set<string>();
  for (const tab of t.tabs) {
    const where = `tab "${tab?.id}"`;
    if (!KEY.test(tab?.id ?? "")) p.push(`${where}: id must be snake_case`);
    if (ids.has(tab.id)) p.push(`${where}: duplicate id`);
    ids.add(tab.id);
    if (!tab.title) p.push(`${where}: title is missing`);
    if (tab.kind === "scalars") {
      if (!Array.isArray(tab.scalars) || !tab.scalars.length)
        p.push(`${where}: scalars is missing or empty`);
      for (const s of tab.scalars ?? []) {
        if (!KEY.test(s.key ?? "")) p.push(`${where}: scalar key "${s.key}" must be snake_case`);
        if (s.type !== "number" && s.type !== "text")
          p.push(`${where}: scalar "${s.key}" type must be number or text`);
      }
    } else if (tab.kind === "table") {
      const cols = Array.isArray(tab.columns) ? tab.columns : [];
      if (!cols.length) p.push(`${where}: columns is missing or empty`);
      const keys = new Set(cols.map((c) => c.key));
      const rowCol = cols.find((c) => c.key === tab.row);
      if (!rowCol || rowCol.formula) p.push(`${where}: row must name an input column`);
      for (const c of cols) {
        if (!KEY.test(c.key ?? "")) p.push(`${where}: column key "${c.key}" must be snake_case`);
        if (c.type !== "number" && c.type !== "text")
          p.push(`${where}: column "${c.key}" type must be number or text`);
        if (c.formula)
          p.push(
            ...checkFormula(
              c.formula,
              `${where} column "${c.key}"`,
              { scalar: keys, row: new Set() },
              cols,
            ),
          );
      }
    } else p.push(`${where}: kind must be scalars or table`);
  }
  for (const s of t.summary ?? []) {
    const tab = t.tabs.find((x) => x.id === s.tab);
    if (!KEY.test(s.key ?? "")) p.push(`summary "${s.key}": key must be snake_case`);
    if (tab?.kind !== "table") {
      p.push(`summary "${s.key}": tab "${s.tab}" is not a table tab`);
      continue;
    }
    const scalarKeys = new Set(t.tabs.flatMap((x) => (x.scalars ?? []).map((sc) => sc.key)));
    p.push(
      ...checkFormula(
        s.formula,
        `summary "${s.key}"`,
        { scalar: scalarKeys, row: new Set((tab.columns ?? []).map((c) => c.key)) },
        tab.columns ?? [],
      ),
    );
  }
  return p;
}

function checkFormula(
  formula: string,
  where: string,
  known: { scalar: Set<string>; row: Set<string> },
  cols: ColumnSpec[],
): string[] {
  try {
    const ids = identifiers(parseExpr(formula));
    const unknown = [
      ...[...ids.scalar].filter((n) => !known.scalar.has(n)),
      ...[...ids.row].filter((n) => !known.row.has(n)),
    ];
    const text = [...ids.scalar, ...ids.row].filter(
      (n) => cols.find((c) => c.key === n)?.type === "text",
    );
    return [
      ...(unknown.length ? [`${where}: formula names unknown ${unknown.join(", ")}`] : []),
      ...(text.length ? [`${where}: formula uses text columns ${text.join(", ")}`] : []),
    ];
  } catch (e) {
    return [`${where}: ${(e as Error).message}`];
  }
}

/** Input columns of a table tab (what a worker fills); formula columns are computed. */
export function inputColumns(tab: TabSpec): ColumnSpec[] {
  return (tab.columns ?? []).filter((c) => !c.formula);
}

// ---- parts (one per tab) ----

export type Source = { file: string; quote: string };
export type Cell =
  | { value: number | string; source: Source; note?: string }
  | { value: null; searched: string; note?: string };
export type Question = { id: string; question: string; options?: string[] };
export type Part = {
  tab: string;
  scalars?: Record<string, Cell>;
  rows?: Record<string, Cell>[];
  questions?: Question[];
};

export function readPart(files: Files, tab: string): Part | undefined {
  const p = files.readJson<Part>(Q.tab(tab));
  return p && !isParseError(p) ? p : undefined;
}

function checkCell(cell: Cell | undefined, type: ValueType, where: string): string[] {
  if (!cell || typeof cell !== "object" || !("value" in cell)) return [`${where} is missing`];
  if (cell.value === null)
    return typeof (cell as { searched?: unknown }).searched === "string"
      ? []
      : [`${where} is null without "searched"`];
  const p: string[] = [];
  if (type === "number" && typeof cell.value !== "number") p.push(`${where} must be a number`);
  if (type === "text" && typeof cell.value !== "string") p.push(`${where} must be text`);
  const src = (cell as { source?: Source }).source;
  if (!src || typeof src.file !== "string" || typeof src.quote !== "string" || !src.quote.trim())
    p.push(`${where} has no source {file, quote}`);
  return p;
}

export function validatePart(t: Template, tabId: string, part: Part | undefined): string[] {
  const tab = t.tabs.find((x) => x.id === tabId);
  if (!tab) return [`the template has no tab "${tabId}"`];
  if (!part) return [`${Q.tab(tabId)} is missing or does not parse`];
  const p: string[] = [];
  if (part.tab !== tabId) p.push(`"tab" must be "${tabId}"`);
  if (tab.kind === "scalars") {
    for (const s of tab.scalars ?? [])
      p.push(...checkCell(part.scalars?.[s.key], s.type, `scalar "${s.key}"`));
  } else {
    if (!Array.isArray(part.rows) || !part.rows.length) p.push("rows is missing or empty");
    for (const [i, row] of (part.rows ?? []).entries()) {
      for (const c of inputColumns(tab))
        p.push(...checkCell(row[c.key], c.type, `row ${i + 1} "${c.key}"`));
      if (row[tab.row ?? ""]?.value === null) p.push(`row ${i + 1} has no "${tab.row}"`);
    }
  }
  for (const q of part.questions ?? [])
    if (!q?.id || !q?.question) p.push("a question lacks id or question");
  return p;
}

export function readAnswers(files: Files): Record<string, unknown> {
  const a = files.readJson<Record<string, unknown>>(Q.answers);
  return a && !isParseError(a) ? a : {};
}

/** Questions of the given parts that answers.json does not answer. */
export function openQuestions(
  parts: (Part | undefined)[],
  answers: Record<string, unknown>,
): (Question & { tab: string })[] {
  return parts.flatMap((part) =>
    (part?.questions ?? [])
      .filter((q) => answers[q.id] === undefined || answers[q.id] === "")
      .map((q) => ({ ...q, tab: part?.tab ?? "" })),
  );
}

// ---- results of compute and audit ----

export type Fill = {
  deliverable: string;
  tabs: number;
  filled: number;
  blank: string[];
  passedOver: string[];
  formulaErrors: string[];
};
export type Verdict = "match" | "mismatch" | "source_not_found" | "unsourced" | "empty";
export type ProvenanceResult = {
  id: string;
  tab: string;
  label: string;
  value: number | string | null;
  verdict: Verdict;
  file?: string;
  quote?: string;
  searched?: string;
};
export type Provenance = { results: ProvenanceResult[]; summary: Record<Verdict, number> };
export type RulingKind = "match" | "mismatch" | "missed" | "absent_in_source";
export type Ruling = {
  id: string;
  ruling: RulingKind;
  note?: string;
  value?: number | string;
  file?: string;
  quote?: string;
};
export type AuditResults = { rulings: Ruling[] };

export const FINDINGS: RulingKind[] = ["mismatch", "missed"];

export function readJsonOf<T>(files: Files, path: string): T | undefined {
  const v = files.readJson<T>(path);
  return v && !isParseError(v) ? v : undefined;
}

// ---- trigger helpers ----

export function written(changes: Changes, path: string): boolean {
  return changes.files.some((f) => f.path === path && f.change !== "removed");
}

export function changedFiles(changes: Changes, prefix: string): string[] {
  return changes.files
    .filter((f) => f.change !== "removed" && f.path.startsWith(`${prefix}/`))
    .map((f) => f.path);
}

/** Retry through the self-loop while attempts remain (`max` in all), then give up. */
export function retryOr(
  ctx: ProcessContext,
  retryEvent: string,
  giveUpEvent: string,
  reason: string,
  max = 2,
): TriggerEvent {
  return ctx.attempt < max ? { event: retryEvent, reason } : { event: giveUpEvent, reason };
}

export function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** The values a house example prints (cell values, its title's product): none may reach the template. */
export function exampleResidue(markdown: string): string[] {
  const out = new Set<string>();
  const title = markdown.match(/^#\s+(.+)$/m)?.[1] ?? "";
  const paren = title.match(/\(([^)]+)\)/)?.[1];
  if (paren) out.add(paren.trim());
  for (const table of tables(markdown)) {
    const valueCols = table.header.map((h, i) =>
      /^(value|field|unit|metric|tab|formula)$/i.test(h) ? -1 : i,
    );
    const isFieldTable = /^field$/i.test(table.header[0] ?? "");
    for (const row of table.rows)
      row.forEach((cell, i) => {
        if (isFieldTable ? /^value$/i.test(table.header[i] ?? "") : valueCols[i] >= 0) {
          const c = cell.trim();
          if (
            /^\d[\d,]*\.\d+$|^\d{3,}$/.test(c) ||
            (/[A-Za-z]/.test(c) && c.length >= 4 && !/[=()]/.test(c))
          )
            out.add(c);
        }
      });
  }
  return [...out];
}

export type MdTable = { heading: string; header: string[]; rows: string[][] };

/** Markdown pipe tables under their `##` headings. */
export function tables(markdown: string): MdTable[] {
  const out: MdTable[] = [];
  let heading = "";
  let current: MdTable | undefined;
  for (const line of markdown.split(/\r?\n/)) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) {
      heading = h[1];
      current = undefined;
      continue;
    }
    if (!/^\s*\|/.test(line)) {
      current = undefined;
      continue;
    }
    const cells = line
      .trim()
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((c) => c.trim());
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
    if (!current) {
      current = { heading, header: cells, rows: [] };
      out.push(current);
    } else current.rows.push(cells);
  }
  return out;
}
