// PROTOTYPE where execution logs live: runs/*.jsonl next to the prototype, written and listed by
// the dev server (scripts/dev.mjs). The built page has no server: listing returns nothing and
// saving fails quietly, so executions there are kept only while the page is open.

import { fromJsonl, type LogLine, toJsonl } from "./log";

export async function listLogs(): Promise<string[]> {
  try {
    const res = await fetch("/runs");
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}

export async function loadLog(name: string): Promise<LogLine[]> {
  const res = await fetch(`/runs/${encodeURIComponent(name)}`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return fromJsonl(await res.text());
}

export async function saveLog(name: string, lines: LogLine[]): Promise<boolean> {
  try {
    return (
      await fetch(`/runs/${encodeURIComponent(name)}`, { method: "PUT", body: toJsonl(lines) })
    ).ok;
  } catch {
    return false;
  }
}

/** `product-report-L2-20261202-101530.jsonl` */
export function logName(pkgKey: string, levelId: string, suffix = "") {
  const t = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
  return `${pkgKey}-${levelId}-${t}${suffix}.jsonl`;
}
