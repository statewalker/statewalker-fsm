export type Issue = { ref: string; title?: string; kind?: string; notes?: string };
export type Finding = { id: string; severity: string; class?: string; scope?: string; summary?: string; failsOpen?: boolean };
export type Judged = { id: string; severity: string; reason: string; fix?: boolean };
export const SEVERITIES = ["critical", "high", "medium", "low"];
export const norm = (v: unknown) => String(v ?? "").replace(/["'`\s]/g, "").toLowerCase();
export const parsed = (v: unknown) =>
  typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v;
export const plain = (s: unknown) => (typeof s === "string" ? s.replace(/[*_`]/g, "") : "");
export const isSha = (v: unknown) => /^[0-9a-f]{40}$/.test(String(v ?? "").trim());
export const firstLine = (s: string) => s.split("\n").find((l) => l.trim())?.trim() ?? "";
/** What the gate is about: the issue, or the repository's release. */
export function subject(kind: unknown, repo: unknown, current: Issue | undefined, handback: any, versionHandback: any) {
  const v = kind === "version";
  const h = parsed(v ? versionHandback : handback) ?? {};
  return { ref: v ? `${repo} release` : String(current?.ref ?? ""), head: String(h.headSha ?? "").trim(), pr: String(h.pr ?? "") };
}
