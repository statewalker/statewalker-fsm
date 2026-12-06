// The deterministic audit: every input value is checked against the quote it cites, and the quote
// against the file it names. What this check cannot settle goes to the auditor.

import type { Files } from "../../../contract/context.ts";
import type { Data } from "./compute.ts";
import {
  type Cell,
  inputColumns,
  type Provenance,
  type ProvenanceResult,
  type Template,
  type Verdict,
} from "./model.ts";

export const normalize = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** Numbers a text prints: read with thousands separators, and read as comma-separated cells (CSV). */
export function numbersIn(text: string): number[] {
  const grouped = [...text.matchAll(/-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?/g)].map((m) =>
    Number(m[0].replace(/,/g, "")),
  );
  const cells = [...text.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  return [...new Set([...grouped, ...cells])].filter((n) => Number.isFinite(n));
}

export function quotePrints(quote: string, value: number | string): boolean {
  if (typeof value === "string") return normalize(quote).includes(normalize(value));
  return numbersIn(quote).some(
    (n) => Math.abs(n - value) < 1e-9 || Math.abs(n / 100 - value) < 1e-9,
  );
}

export function verdictOf(files: Files, cell: Cell | undefined): Verdict {
  if (!cell || cell.value === null) return "empty";
  const src = "source" in cell ? cell.source : undefined;
  if (!src?.file || !src.quote) return "unsourced";
  const body = files.readText(src.file);
  if (body === undefined || !normalize(body).includes(normalize(src.quote)))
    return "source_not_found";
  return quotePrints(src.quote, cell.value) ? "match" : "mismatch";
}

export function checkProvenance(t: Template, data: Data, files: Files): Provenance {
  const results: ProvenanceResult[] = [];
  const push = (id: string, tab: string, label: string, cell: Cell | undefined) => {
    const src = cell && "source" in cell ? cell.source : undefined;
    results.push({
      id,
      tab,
      label,
      value: cell?.value ?? null,
      verdict: verdictOf(files, cell),
      ...(src ? { file: src.file, quote: src.quote } : {}),
      ...(cell && "searched" in cell ? { searched: cell.searched } : {}),
    });
  };
  for (const tab of t.tabs) {
    const d = data.tabs[tab.id];
    if (tab.kind === "scalars")
      for (const s of tab.scalars ?? [])
        push(`${tab.id}.${s.key}`, tab.id, s.label, d?.scalars?.[s.key]);
    else
      for (const row of d?.rows ?? []) {
        const name = String(row[tab.row ?? ""]?.value ?? "?");
        for (const c of inputColumns(tab))
          push(`${tab.id}[${name}].${c.key}`, tab.id, `${name} — ${c.label}`, row[c.key] as Cell);
      }
  }
  const summary = { match: 0, mismatch: 0, source_not_found: 0, unsourced: 0, empty: 0 } as Record<
    Verdict,
    number
  >;
  for (const r of results) summary[r.verdict]++;
  return { results, summary };
}

/** Where an id points in the parts: `tab.key` (scalar) or `tab[row].key` (table cell). */
export function parseId(id: string): { tab: string; row?: string; key: string } | undefined {
  const m = id.match(/^(\w+)(?:\[(.+)\])?\.(\w+)$/);
  return m ? { tab: m[1], row: m[2], key: m[3] } : undefined;
}
