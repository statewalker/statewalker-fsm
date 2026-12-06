// Merge the parts into one data set, evaluate the template's formulas and summary, render the table.

import { type Env, evaluate, parseExpr } from "./expr.ts";
import { type Cell, type Fill, inputColumns, type Part, Q, type Template } from "./model.ts";

export type DataCell = Cell | { value: number | null; formula: string; error?: string };
export type DataTab = {
  title: string;
  kind: "scalars" | "table";
  blank: boolean;
  scalars?: Record<string, Cell>;
  rows?: Record<string, DataCell>[];
};
export type SummaryValue = {
  label: string;
  tab: string;
  formula: string;
  unit?: string;
  value: number | null;
  error?: string;
};
export type Data = {
  template: string;
  tabs: Record<string, DataTab>;
  summary: Record<string, SummaryValue>;
};

export function compute(
  t: Template,
  parts: Record<string, Part | undefined>,
  passedOver: string[] = [],
): { data: Data; fill: Fill } {
  const data: Data = { template: t.name, tabs: {}, summary: {} };
  const errors: string[] = [];
  const blank: string[] = [];
  const scalars: Record<string, number | null> = {};
  for (const tab of t.tabs) {
    const part = passedOver.includes(tab.id) ? undefined : parts[tab.id];
    if (!part) blank.push(tab.id);
    if (tab.kind === "scalars") {
      const values: Record<string, Cell> = {};
      for (const s of tab.scalars ?? []) {
        values[s.key] = part?.scalars?.[s.key] ?? {
          value: null,
          searched: part ? "not written" : "tab not filled",
        };
        const v = values[s.key].value;
        scalars[s.key] = typeof v === "number" ? v : null;
      }
      data.tabs[tab.id] = { title: tab.title, kind: "scalars", blank: !part, scalars: values };
    } else {
      const rows: Record<string, DataCell>[] = [];
      for (const raw of part?.rows ?? []) {
        const row: Record<string, DataCell> = {};
        for (const c of inputColumns(tab))
          row[c.key] = raw[c.key] ?? { value: null, searched: "not written" };
        const env: Env = { get: (n) => (n in row ? numberOf(row[n]) : undefined) };
        for (const c of tab.columns ?? []) {
          if (!c.formula) continue;
          try {
            row[c.key] = { value: evaluate(parseExpr(c.formula), env), formula: c.formula };
          } catch (e) {
            const error = (e as Error).message;
            row[c.key] = { value: null, formula: c.formula, error };
            errors.push(`${tab.id} row "${text(raw[tab.row ?? ""])}" ${c.key}: ${error}`);
          }
        }
        rows.push(row);
      }
      data.tabs[tab.id] = { title: tab.title, kind: "table", blank: !part, rows };
    }
  }
  for (const s of t.summary ?? []) {
    const rows = data.tabs[s.tab]?.rows ?? [];
    const env: Env = {
      get: (n) => (n in scalars ? scalars[n] : undefined),
      rows: rows.map((row) => ({ get: (n: string) => (n in row ? numberOf(row[n]) : undefined) })),
    };
    try {
      data.summary[s.key] = {
        label: s.label,
        tab: s.tab,
        formula: s.formula,
        unit: s.unit,
        value: evaluate(parseExpr(s.formula), env),
      };
    } catch (e) {
      const error = (e as Error).message;
      data.summary[s.key] = {
        label: s.label,
        tab: s.tab,
        formula: s.formula,
        unit: s.unit,
        value: null,
        error,
      };
      errors.push(`summary ${s.key}: ${error}`);
    }
  }
  const fill: Fill = {
    deliverable: Q.table,
    tabs: t.tabs.length,
    filled: t.tabs.length - blank.length,
    blank,
    passedOver,
    formulaErrors: errors,
  };
  return { data, fill };
}

function numberOf(cell: DataCell | undefined): number | null {
  return typeof cell?.value === "number" ? cell.value : null;
}

function text(cell: DataCell | undefined): string {
  return cell?.value === null || cell?.value === undefined ? "—" : String(cell.value);
}

function fmt(cell: DataCell | SummaryValue | undefined): string {
  if (!cell || cell.value === null || cell.value === undefined) return "—";
  if (typeof cell.value === "number")
    return "formula" in cell ? cell.value.toFixed(2) : String(cell.value);
  return cell.value;
}

export function tableMarkdown(t: Template, data: Data): string {
  const out: string[] = [`# ${t.name}`, ""];
  for (const tab of t.tabs) {
    const d = data.tabs[tab.id];
    out.push(`## ${tab.title}`, "");
    if (d?.blank) out.push("_Not filled._", "");
    if (tab.kind === "scalars") {
      out.push("| Field | Value | Unit | Source |", "|---|---|---|---|");
      for (const s of tab.scalars ?? []) {
        const c = d?.scalars?.[s.key];
        const src =
          c && "source" in c
            ? c.source.file
            : c && "searched" in c
              ? `not found (${c.searched})`
              : "";
        out.push(`| ${s.label} | ${fmt(c)} | ${s.unit ?? ""} | ${src} |`);
      }
    } else {
      const cols = tab.columns ?? [];
      out.push(
        `| ${cols.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label)).join(" | ")} |`,
        `|${cols.map(() => "---").join("|")}|`,
      );
      for (const row of d?.rows ?? [])
        out.push(`| ${cols.map((c) => fmt(row[c.key])).join(" | ")} |`);
    }
    out.push("");
  }
  if (t.summary?.length) {
    out.push("## Summary", "", "| Metric | Value | Unit |", "|---|---|---|");
    for (const s of t.summary)
      out.push(
        `| ${s.label} | ${fmt({ ...data.summary[s.key], formula: s.formula })} | ${s.unit ?? ""} |`,
      );
    out.push("");
  }
  return `${out.join("\n").trimEnd()}\n`;
}
