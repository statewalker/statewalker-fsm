// Lane's triggers: the issues one after another (Pick), each hand-back checked for green CI (Fix,
// bounded), the gate (Review, Judge, Amend, bounded to three passes), the landing, the release, and
// the hold that leaves a Waiting on human comment. Report sends the lane's end to the coordinator.
import { observe } from "@statewalker/fsm.process/triggers";

type Issue = { ref: string; kind?: string; title?: string; buildsOn?: string };
type Hb = { repo: string; pr: number; headSha: string; ticket: string; ci?: string };

const parse = (v: unknown): any => {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return null; }
};
const sha = (v: unknown) => String(v ?? "").replace(/["'`\s]/g, "").toLowerCase();
const isSha = (v: unknown) => /^[0-9a-f]{40}$/.test(sha(v));
const list = (v: unknown): any[] => { const p = parse(v); return Array.isArray(p) ? p : []; };
const uniq = (a: any[]) => [...new Set(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))))].map((x) => { try { return JSON.parse(x); } catch { return x; } });

function handbackProblems(hb: any, ticket: string): string[] {
  if (!hb || typeof hb !== "object") return ["handback is not a JSON object"];
  const out: string[] = [];
  if (!(Number(hb.pr) > 0)) out.push("handback.pr is not a pull request number");
  if (!isSha(hb.headSha)) out.push("handback.headSha is not a 40-character SHA");
  if (String(hb.ticket ?? "").trim() !== ticket) out.push(`handback.ticket is not ${ticket}`);
  if (String(hb.ci ?? "").toLowerCase() !== "green") out.push(`CI on the head is ${hb.ci ?? "unknown"}, not green`);
  return out;
}

export const Prepare = observe({ watch: ["file:/prepare.md", "var:previous"] }, (d) => {
  const text = (d.get("file:/prepare.md") as string | undefined) ?? "";
  if (!/^## Deferred bugs/m.test(text) || !/^## Release mechanics/m.test(text)) return "failed";
  const prev = (d.get("var:previous") as Record<string, any> | undefined) ?? {};
  return {
    event: "prepared",
    assign: {
      position: 0, merged: prev.merged ?? [], waiting: prev.waiting ?? [], fixedAll: prev.fixed ?? [], filedAll: prev.filed ?? [],
      laneEnd: "", remaining: [],
    },
  };
});

export const Pick = observe({ watch: ["var:issues", "var:position", "var:merged", "var:waiting"] }, (d) => {
  const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
  const pos = (d.get("var:position") as number | undefined) ?? 0;
  const merged = (d.get("var:merged") as unknown[] | undefined) ?? [];
  const waiting = (d.get("var:waiting") as unknown[] | undefined) ?? [];
  if (pos < issues.length)
    return { event: "next", assign: { current: issues[pos], hb: null, tries: 0, holdKind: "noPr", holdWhy: `The fix for ${issues[pos].ref} could not be completed` } };
  if (merged.length > 0)
    return { event: "release", assign: { tries: 0, holdKind: "release", holdWhy: "The version pull request could not be opened or published" } };
  return { event: "idle", assign: { laneEnd: waiting.length ? "waiting" : "finished" } };
});

export const Fix = observe({ watch: ["var:handback", "var:filed", "var:tries", "var:current", "var:filedAll"] }, (d) => {
  const hb = parse(d.get("var:handback"));
  const cur = d.get("var:current") as Issue;
  const tries = (d.get("var:tries") as number | undefined) ?? 0;
  const problems = handbackProblems(hb, cur.ref);
  const filedAll = uniq([...((d.get("var:filedAll") as unknown[]) ?? []), ...list(d.get("var:filed"))]);
  if (problems.length === 0)
    return {
      event: "handedBack",
      assign: { hb: { ...hb, pr: Number(hb.pr), headSha: sha(hb.headSha) }, kind: "issue", holdKind: "openPr", holdWhy: "", pass: 0, lastReviewed: "", judged: [], fixedPr: [], filedAll },
    };
  const reason = `The hand-back for ${cur.ref} is not ready: ${problems.join("; ")}`;
  if (tries < 2) return { event: "redCi", facts: { reason }, assign: { tries: tries + 1, filedAll } };
  const open = Number(hb?.pr) > 0;
  return {
    event: "checkFailed",
    assign: {
      tries: tries + 1, filedAll, holdKind: open ? "openPr" : "noPr", holdWhy: `${reason} (after three hand-backs)`,
      ...(open ? { hb: { ...hb, pr: Number(hb.pr), headSha: sha(hb.headSha) } } : {}),
    },
  };
});

export const VersionPr = observe({ watch: ["var:handback"] }, (d) => {
  const hb = parse(d.get("var:handback"));
  if (handbackProblems(hb, "release").length) return "failed";
  return { event: "handedBack", assign: { hb: { ...hb, pr: Number(hb.pr), headSha: sha(hb.headSha) }, kind: "release", holdKind: "openPr", holdWhy: "", pass: 0, lastReviewed: "", judged: [], fixedPr: [] } };
});

export const Review = observe({ watch: ["var:review", "var:hb", "var:pass", "var:filedAll"] }, (d) => {
  const r = parse(d.get("var:review"));
  const hb = d.get("var:hb") as Hb;
  if (!r || !Array.isArray(r.findings) || sha(r.reviewedSha) !== hb.headSha) return "failed";
  const pass = ((d.get("var:pass") as number | undefined) ?? 0) + 1;
  const filedAll = uniq([...((d.get("var:filedAll") as unknown[]) ?? []), ...list(r.filed)]);
  return { event: "reviewed", assign: { pass, filedAll } };
});

export const Judge = observe({ watch: ["var:verdict", "var:pass", "var:hb", "var:review"] }, (d) => {
  const v = parse(d.get("var:verdict"));
  const hb = d.get("var:hb") as Hb;
  const pass = (d.get("var:pass") as number | undefined) ?? 1;
  if (!v || !["merge", "fix", "hold"].includes(v.decision) || sha(v.sha) !== hb.headSha) return "failed";
  const findings: any[] = Array.isArray(v.findings) ? v.findings : [];
  const critical = v.critical === true || String(v.critical) === "true";
  if (v.decision === "hold")
    return { event: "held", assign: { judgedVerdict: v, holdWhy: String(v.humanSteps ?? "The gate decided Waiting on human") } };
  if (v.decision === "merge") return { event: "approved", assign: { judgedVerdict: v } };
  if (findings.length === 0 || findings.some((f) => !String(f.row ?? "").trim() || !String(f.gateLine ?? "").trim().startsWith("<!-- gate:"))) return "failed";
  if (critical && pass >= 3)
    return {
      event: "held",
      assign: { judgedVerdict: v, holdWhy: `A critical finding is still open after three passes: ${findings.map((f) => f.title).join("; ")}` },
    };
  return { event: "fix", assign: { judgedVerdict: v } };
});

// Fixes count as "fixed before merging" only once their pull request merges (Land, Publish).
export const Amend = observe({ watch: ["var:amended", "var:hb", "var:fixedPr"] }, (d) => {
  const a = parse(d.get("var:amended"));
  const hb = d.get("var:hb") as Hb;
  if (!a || !isSha(a.headSha) || sha(a.headSha) === hb.headSha || String(a.ci ?? "").toLowerCase() !== "green") return "failed";
  const fixedPr = uniq([...((d.get("var:fixedPr") as unknown[]) ?? []), ...list(a.fixed)]);
  return { event: "amended", assign: { hb: { ...hb, headSha: sha(a.headSha) }, fixedPr } };
});

export const AfterFix = observe({ watch: ["var:judgedVerdict", "var:review"] }, (d) => {
  const v = d.get("var:judgedVerdict") as { critical?: unknown; findings?: unknown[] };
  const r = parse(d.get("var:review")) ?? {};
  return v.critical === true || String(v.critical) === "true"
    ? { event: "reverify", assign: { route: "reverify", lastReviewed: sha(r.reviewedSha), judged: v.findings ?? [] } }
    : { event: "merge", assign: { route: "merge" } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

export const AfterGate = observe({ watch: ["var:kind"] }, (d) =>
  d.get("var:kind") === "release" ? { event: "release", assign: { route: "release" } } : { event: "issue", assign: { route: "issue" } },
);

export const Land = observe({ watch: ["var:landed", "var:hb", "var:current", "var:merged", "var:position", "var:fixedAll", "var:fixedPr"] }, (d) => {
  const l = parse(d.get("var:landed"));
  const hb = d.get("var:hb") as Hb;
  const cur = d.get("var:current") as Issue;
  const yes = (x: unknown) => x === true || String(x) === "true";
  if (!l || !yes(l.merged) || !yes(l.recordPosted) || !yes(l.closed) || sha(l.expectedHeadSha) !== hb.headSha) return "failed";
  const merged = [...((d.get("var:merged") as unknown[]) ?? []), { ref: cur.ref, pr: hb.pr, sha: hb.headSha }];
  const fixedAll = uniq([...((d.get("var:fixedAll") as unknown[]) ?? []), ...((d.get("var:fixedPr") as unknown[]) ?? [])]);
  return { event: "landed", assign: { merged, fixedAll, position: ((d.get("var:position") as number) ?? 0) + 1 } };
});

export const Publish = observe({ watch: ["var:release", "var:waiting", "var:fixedAll", "var:fixedPr"] }, (d) => {
  const r = parse(d.get("var:release"));
  const fixedAll = uniq([...((d.get("var:fixedAll") as unknown[]) ?? []), ...((d.get("var:fixedPr") as unknown[]) ?? [])]);
  const waiting = (d.get("var:waiting") as string[] | undefined) ?? [];
  const comment = String(r?.comment ?? "").trim();
  if (r?.status === "published" && Array.isArray(r.versions) && r.versions.length > 0)
    return { event: "published", assign: { rel: r, fixedAll, laneEnd: waiting.length ? "waiting" : "finished" } };
  if (r?.status === "firstPublish" && comment.startsWith("Waiting on human: first publish of"))
    return { event: "firstPublish", assign: { rel: r, laneEnd: "waiting", waiting: [...waiting, comment] } };
  if (r?.status === "untrusted" && /npm trust github/.test(comment) && /re-run the failed publish job/i.test(comment))
    return { event: "untrusted", assign: { rel: r, fixedAll, laneEnd: "waiting", waiting: [...waiting, comment] } };
  return "failed";
});

export const Hold = observe(
  { watch: ["var:held", "var:holdKind", "var:waiting", "var:position", "var:issues", "var:previous"] },
  (d) => {
    const h = parse(d.get("var:held"));
    const comment = String(h?.comment ?? "").trim();
    if (!comment.startsWith("Waiting on human:")) return "failed";
    const prev = (d.get("var:previous") as Record<string, any> | undefined) ?? {};
    const waiting = [...((d.get("var:waiting") as string[] | undefined) ?? prev.waiting ?? []), `${h.target}: ${comment}`];
    const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
    const pos = d.get("var:position") as number | undefined;
    const kind = d.get("var:holdKind");
    if (kind === "openPr") return { event: "blocked", assign: { waiting, laneEnd: "blocked", remaining: issues.slice((pos ?? 0) + 1) } };
    if (kind === "noPr") return { event: "skipped", assign: { waiting, position: (pos ?? 0) + 1 } };
    return { event: "stopped", assign: { waiting, laneEnd: "waiting", remaining: issues.slice(pos ?? 0) } };
  },
);

export const Report = observe({ watch: ["var:reported", "var:laneEnd"] }, (d) => {
  if (!d.get("var:reported")) return undefined;
  const end = d.get("var:laneEnd");
  return end === "blocked" ? "blocked" : end === "waiting" ? "waiting" : "finished";
});
