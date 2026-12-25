// Shared by Followup's trigger and stand-in: what the source says must wait on the human.
export type Row = { issue: string; pr: string; mergeSha: string; fixed?: string[]; filed?: string[] };
export type LaneResult = {
  key: string; repo: string; round: number; branch: string; rows: Row[];
  held?: { ref: string; pr?: string; steps: string; filed?: string[] } | null;
  release?: { status: string; pr?: string; packages?: Record<string, string>; steps?: string } | null;
  stopped?: string | null; rest: string[]; filed: string[];
};
export const norm = (v: unknown) => String(v ?? "").replace(/["'`\s]/g, "").toLowerCase();
export const parsed = (v: unknown) =>
  typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v;

/** Each item waiting on the human: an issue reference or "<repo> release". */
export function expectedWaiting(results: LaneResult[] | undefined, leftOver: string[] | undefined) {
  const out: string[] = [];
  const add = (r: string) => { if (!out.includes(r)) out.push(r); };
  for (const r of results ?? []) {
    if (r.held) add(r.held.ref);
    if (r.stopped) (r.rest.length ? r.rest : [`${r.repo} release`]).forEach(add);
    if (r.release && r.release.status !== "published") add(`${r.repo} release`);
  }
  for (const ref of leftOver ?? []) add(ref);
  return out;
}
export const slug = (repo: string) => repo.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();
