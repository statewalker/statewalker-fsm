// Lane's triggers. Per issue: Pick → Fix (green CI) → Gate (Review → Judge → ApplyFix …) → Merge.
// The gate's passes are counted in `pass` (reset at each handback); a verdict is checked against the
// rubric before it routes. Per-issue data (done, waiting, fixed, filed) is added only when the issue ends.
import { observe } from "@statewalker/fsm.process/triggers";

type Issue = { ref: string; number: number; kind: string; title?: string; notes?: string };
type Head = { pr: number; head: string };

const parse = (v: unknown) => (typeof v === "string" && /^[[{]/.test(v.trim()) ? JSON.parse(v) : v);
const id = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");
const num = (v: unknown) => Number(String(v ?? "").replace(/[^0-9]/g, ""));
const DECISIONS = ["merge", "fix", "reverify", "reproduce", "hold"];
const ORDER = ["low", "medium", "high", "critical"];
const toFile = (judged: { findings?: { reason: string }[] } | undefined) => (judged?.findings ?? []).filter((f) => /^file as a new issue/i.test(String(f.reason).trim())).length;

export const Prepare = observe({ watch: ["var:releaseInfo", "file:/prep.md"] }, (d) => {
  const info = parse(d.get("var:releaseInfo")) as any;
  const prep = d.get("file:/prep.md") as string | undefined;
  if (!info || !prep) return undefined;
  if (!/^## Deferred bugs/m.test(prep) || !/^## Release/m.test(prep) || !info.versionPr || !info.publishJob) return "failed";
  return { event: "prepared", assign: { position: 0, tries: 0, done: [], waiting: [], fixed: [], filed: [], laneEnd: "", release: { status: "none" }, checkout: String(info.checkout ?? "") } };
});

export const Pick = observe({ watch: ["var:issues", "var:position"] }, (d) => {
  const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
  const position = Number(d.get("var:position") ?? 0);
  return position < issues.length ? { event: "next", assign: { current: issues[position] } } : "done";
});

export const Fix = observe({ watch: ["var:handback", "var:current", "var:tries", "var:filed"] }, (d) => {
  const h = parse(d.get("var:handback")) as any;
  const current = d.get("var:current") as Issue | undefined;
  if (!h || !current) return undefined;
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  const prHead: Head = { pr: num(h.pr), head: id(h.head) };
  const problems: string[] = [];
  if (id(h.ticket) !== current.ref) problems.push(`the handback names ${id(h.ticket)}, not ${current.ref}`);
  if (!/^[0-9a-f]{40}$/.test(prHead.head)) problems.push("the head is not a 40-character SHA");
  if (!prHead.pr) problems.push("no pull request number");
  if (id(h.ci) !== "green") problems.push(`CI on ${prHead.head} is ${id(h.ci) || "unknown"}: make it green before handing back`);
  if (!problems.length) {
    const filed = [...((d.get("var:filed") as string[] | undefined) ?? []), ...((h.filed ?? []) as string[]).map(id)];
    return { event: "handedBack", assign: { kind: "issue", pass: 0, judgeTries: 0, prHead, filed, fixedHere: [], tries: 0 } };
  }
  if (tries >= 3) return { event: "checkFailed", assign: { kind: "issue", prHead, holdWhy: `no green handback after three tries (${problems.join("; ")})`, tries } };
  return { event: "red", facts: { reason: `Check: ${problems.join("; ")}` }, assign: { tries } };
});

export const Review = observe({ watch: ["var:findings", "var:prHead", "var:pass", "file:/review.md"] }, (d) => {
  const f = parse(d.get("var:findings")) as any;
  const prHead = d.get("var:prHead") as Head | undefined;
  if (!f || !prHead || !d.get("file:/review.md")) return undefined;
  if (id(f.head) !== prHead.head) return "failed";
  const items = ((f.items ?? []) as any[]).map((i) => ({ ...i, id: id(i.id), severity: String(i.severity ?? "").toLowerCase(), class: String(i.class ?? "").toLowerCase() }));
  return { event: "reviewed", assign: { pass: Number(d.get("var:pass") ?? 0) + 1, reviewItems: items } };
});

function verdictProblems(v: any, items: any[]): string[] {
  const problems: string[] = [];
  if (!DECISIONS.includes(String(v.decision))) problems.push(`the decision must be one of ${DECISIONS.join(", ")}`);
  const judged = new Map<string, any>(((v.findings ?? []) as any[]).map((f) => [id(f.id), f]));
  for (const i of items) {
    const j = judged.get(i.id);
    if (!j) { problems.push(`finding ${i.id} is not judged`); continue; }
    const sev = String(j.severity ?? "").toLowerCase();
    if (!ORDER.includes(sev)) problems.push(`finding ${i.id} has no severity of ${ORDER.join(", ")}`);
    if (String(j.class ?? i.class).toLowerCase() === "d" && sev !== "critical") problems.push(`finding ${i.id} newly grants authority (class d): it is critical`);
    if (i.failsOpen === true && ORDER.indexOf(sev) < 2) problems.push(`finding ${i.id} fails open: it is at least high`);
    if (!String(j.reason ?? "").trim()) problems.push(`finding ${i.id} has no reason`);
    if (i.outOfScope === true && !/^file as a new issue/i.test(String(j.reason ?? "").trim())) problems.push(`finding ${i.id} is outside the pull request's scope: its reason starts "file as a new issue"`);
  }
  const sevs = [...judged.values()].map((j) => String(j.severity ?? "").toLowerCase());
  if (sevs.includes("critical") && ["merge", "fix"].includes(String(v.decision))) problems.push("a critical finding needs reverify (or hold), not merge or fix");
  if (String(v.decision) === "fix" && ![...judged.values()].some((j) => String(j.row ?? "").trim())) problems.push("a fix needs the record row of each finding to fix");
  if (!/<!--\s*gate:.*-->/.test(String(v.gate ?? ""))) problems.push("no <!-- gate: ... --> line");
  return problems;
}

export const Judge = observe({ watch: ["var:verdict", "var:reviewItems", "var:pass", "var:judgeTries", "var:fixedHere", "file:/verdict.md"] }, (d) => {
  const v = parse(d.get("var:verdict")) as any;
  if (!v || !d.get("file:/verdict.md")) return undefined;
  const items = (d.get("var:reviewItems") as any[] | undefined) ?? [];
  const problems = verdictProblems(v, items);
  if (problems.length) {
    const judgeTries = Number(d.get("var:judgeTries") ?? 0) + 1;
    if (judgeTries >= 3) return { event: "checkFailed", assign: { judgeTries, holdReason: `the verdict broke the rubric three times (${problems.join("; ")})` } };
    return { event: "unclear", facts: { reason: `Check: ${problems.join("; ")}` }, assign: { judgeTries } };
  }
  const findings = ((v.findings ?? []) as any[]).map((f) => ({ id: id(f.id), severity: String(f.severity).toLowerCase(), class: String(f.class ?? ""), reason: String(f.reason ?? ""), row: String(f.row ?? "") }));
  const judged = { decision: String(v.decision), findings, gate: String(v.gate) };
  const pass = Number(d.get("var:pass") ?? 0);
  if (["reverify", "reproduce"].includes(judged.decision) && pass >= 3)
    return { event: "hold", assign: { judged, judgeTries: 0, holdReason: `a finding is still open after three passes (${findings.map((f) => `${f.id} ${f.severity}`).join(", ")})` } };
  const fixedHere = [...((d.get("var:fixedHere") as string[] | undefined) ?? []), ...(["fix", "reverify"].includes(judged.decision) ? findings.filter((f) => ORDER.indexOf(f.severity) >= 2).map((f) => `${f.id} (${f.severity}): ${f.reason}`) : [])];
  const holdReason = judged.decision === "hold" ? `the judge holds it: ${findings.map((f) => `${f.id} ${f.severity}`).join(", ")}` : "";
  const assign = { judged, judgeTries: 0, fixedHere, holdReason };
  const dec = judged.decision;
  return { event: dec === "merge" ? "merge" : dec === "fix" ? "fix" : dec === "reverify" ? "reverify" : dec === "reproduce" ? "reproduce" : "hold", assign };
});

export const ApplyFix = observe({ watch: ["var:fixback", "var:prHead", "var:judged"] }, (d) => {
  const f = parse(d.get("var:fixback")) as any;
  const prHead = d.get("var:prHead") as Head | undefined;
  const judged = d.get("var:judged") as { decision: string } | undefined;
  if (!f || !prHead || !judged) return undefined;
  const head = id(f.head);
  if (!/^[0-9a-f]{40}$/.test(head) || head === prHead.head || id(f.ci) !== "green")
    return { event: "checkFailed", assign: { holdReason: `the fix left no new head with green CI (head ${head}, CI ${id(f.ci)})` } };
  return { event: judged.decision === "reverify" ? "fixedToReverify" : "fixedToMerge", assign: { prHead: { pr: prHead.pr, head } } };
});

export const Cleared = observe({ watch: ["state:visit"] }, () => ({ event: "cleared", assign: { gateResult: "cleared" } }));

export const Held = observe({ watch: ["var:holdReason"] }, (d) => ({
  event: "held",
  assign: { gateResult: "held", holdWhy: String(d.get("var:holdReason") || "held by the gate") },
}));

export const AfterClear = observe({ watch: ["var:kind"] }, (d) =>
  d.get("var:kind") === "release" ? { event: "release", assign: { route: "release" } } : { event: "issue", assign: { route: "issue" } },
);

export const Merge = observe({ watch: ["var:merged", "var:prHead", "var:current", "var:position", "var:done", "var:fixed", "var:fixedHere", "var:judged", "var:filed"] }, (d) => {
  const m = parse(d.get("var:merged")) as any;
  const prHead = d.get("var:prHead") as Head | undefined;
  const current = d.get("var:current") as Issue | undefined;
  if (!m || !prHead || !current) return undefined;
  const newIssues = ((m.filed ?? []) as unknown[]).map(id);
  if (num(m.pr) !== prHead.pr || id(m.expectedHead) !== prHead.head || m.record !== true || m.closed !== true || newIssues.length < toFile(d.get("var:judged") as any)) return "failed";
  const done = [...((d.get("var:done") as any[] | undefined) ?? []), { ref: current.ref, pr: prHead.pr, mergeSha: id(m.mergeSha), status: "merged" }];
  const fixed = [...((d.get("var:fixed") as string[] | undefined) ?? []), ...((d.get("var:fixedHere") as string[] | undefined) ?? []).map((f) => `${current.ref}: ${f}`)];
  const filed = [...((d.get("var:filed") as string[] | undefined) ?? []), ...newIssues];
  return { event: "merged", assign: { position: Number(d.get("var:position") ?? 0) + 1, done, fixed, filed, tries: 0 } };
});

export const Block = observe({ watch: ["var:hold", "var:kind", "var:current", "var:issues", "var:position", "var:prHead", "var:holdWhy", "var:waiting", "var:done"] }, (d) => {
  const h = parse(d.get("var:hold")) as any;
  const current = d.get("var:current") as Issue | undefined;
  if (!h || !current) return undefined;
  if (!/^\s*Waiting on human/i.test(String(h.comment ?? "").replace(/[*_`#>]/g, ""))) return "failed";
  const prHead = d.get("var:prHead") as Head | undefined;
  const why = String(d.get("var:holdWhy") ?? "");
  const waiting = [...((d.get("var:waiting") as string[] | undefined) ?? []), `${current.ref}: pull request #${prHead?.pr ?? "?"} left open: ${why}`];
  if (d.get("var:kind") === "release")
    return { event: "releaseHeld", assign: { waiting, laneEnd: "finished", release: { status: "held", pr: prHead?.pr } } };
  const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
  const position = Number(d.get("var:position") ?? 0);
  const done = [...((d.get("var:done") as any[] | undefined) ?? []), { ref: current.ref, pr: prHead?.pr, status: "waiting on human" }];
  return { event: "blocked", assign: { waiting, done, laneEnd: "blocked", remaining: issues.slice(position + 1) } };
});

export const WaitLower = observe({ watch: ["shared:/released/*", "var:waitFor"] }, (d) => {
  const names = d.list("shared:/released").map((e: { name: string }) => e.name);
  const waitFor = (d.get("var:waitFor") as string[] | undefined) ?? [];
  return waitFor.every((r) => names.some((n) => n.endsWith(`${r.replace("/", "-")}.json`))) ? "lowerReleased" : undefined;
});

export const VersionPr = observe({ watch: ["var:versionPr", "var:repo"] }, (d) => {
  const v = parse(d.get("var:versionPr")) as any;
  if (!v) return undefined;
  const prHead: Head = { pr: num(v.pr), head: id(v.head) };
  const packages = ((v.packages ?? []) as any[]).map((p) => ({ name: String(p.name), version: id(p.version), isNew: p.isNew === true || p.isNew === "true" }));
  const current = { ref: `${d.get("var:repo")}#${prHead.pr}`, number: prHead.pr, kind: "release", title: "version packages", notes: "release path (class e)" };
  if (id(v.ci) !== "green" || !packages.length || !/^[0-9a-f]{40}$/.test(prHead.head))
    return { event: "checkFailed", assign: { kind: "release", prHead, current, holdWhy: `the version pull request has CI ${id(v.ci) || "unknown"} and ${packages.length} package(s)` } };
  return { event: "versionReady", assign: { kind: "release", pass: 0, judgeTries: 0, fixedHere: [], prHead, current, versionInfo: { pr: prHead.pr, head: prHead.head, packages } } };
});

export const NewPackage = observe({ watch: ["var:versionInfo"] }, (d) => {
  const info = d.get("var:versionInfo") as { packages: { name: string; isNew: boolean }[] } | undefined;
  if (!info) return undefined;
  const fresh = info.packages.filter((p) => p.isNew).map((p) => p.name);
  return fresh.length ? { event: "newPackage", assign: { newPackages: fresh } } : { event: "existing", assign: { newPackages: [] } };
});

export const Publish = observe({ watch: ["var:publish", "var:versionInfo", "var:judged", "var:filed"] }, (d) => {
  const p = parse(d.get("var:publish")) as any;
  const info = d.get("var:versionInfo") as { pr: number; packages: { name: string; version: string }[] } | undefined;
  if (!p || !info) return undefined;
  const newIssues = ((p.filed ?? []) as unknown[]).map(id);
  if (p.merged !== true || p.record !== true || newIssues.length < toFile(d.get("var:judged") as any)) return "failed";
  const filed = [...((d.get("var:filed") as string[] | undefined) ?? []), ...newIssues];
  const notFound = ((p.notFound ?? []) as string[]).map(String);
  if (notFound.length) {
    return { event: "untrusted", assign: { filed, release: { status: "untrusted", pr: info.pr, notFound } } };
  }
  const served = (p.served ?? {}) as Record<string, string>;
  const ok = info.packages.every((k) => id(served[k.name]) === k.version);
  if (String(p.job) !== "success" || !ok) return "failed";
  return { event: "published", assign: { filed, laneEnd: "finished", release: { status: "published", pr: info.pr, served } } };
});

export const HoldFirst = observe({ watch: ["var:holdFirst", "var:newPackages", "var:versionInfo", "var:waiting"] }, (d) => {
  const h = parse(d.get("var:holdFirst")) as any;
  const fresh = (d.get("var:newPackages") as string[] | undefined) ?? [];
  const info = d.get("var:versionInfo") as { pr: number } | undefined;
  if (!h || !info) return undefined;
  const c = String(h.comment ?? "");
  if (!/Waiting on human: first publish of/i.test(c) || !fresh.every((n) => c.includes(n))) return "failed";
  const waiting = [...((d.get("var:waiting") as string[] | undefined) ?? []), ...fresh.map((n) => `First publish of ${n} and its npm trusted publisher; then merge the version pull request #${info.pr}.`)];
  return { event: "firstPublishHeld", assign: { waiting, laneEnd: "finished", release: { status: "first publish needed", pr: info.pr, packages: fresh } } };
});

export const Trust = observe({ watch: ["var:trust", "var:release", "var:waiting"] }, (d) => {
  const t = parse(d.get("var:trust")) as any;
  const release = d.get("var:release") as { pr: number; notFound: string[] } | undefined;
  if (!t || !release) return undefined;
  const c = String(t.comment ?? "");
  if (!/npm trust github/.test(c) || !/re-run the failed publish job/i.test(c)) return "failed";
  const waiting = [...((d.get("var:waiting") as string[] | undefined) ?? []), ...(release.notFound ?? []).map((n) => `Add the npm trusted publisher for ${n} (commands on #${release.pr}), then re-run the failed publish job.`)];
  return { event: "trustRequested", assign: { waiting, laneEnd: "finished" } };
});

export const Broken = observe({ watch: ["state:visit", "var:waiting", "var:current"] }, (d) => {
  const current = d.get("var:current") as Issue | undefined;
  const waiting = [...((d.get("var:waiting") as string[] | undefined) ?? []), `A step of the lane failed${current ? ` at ${current.ref}` : ""}: look at the run and finish it by hand.`];
  return { event: "broke", assign: { laneEnd: "broken", waiting } };
});

export const Report = observe({ watch: ["var:reported", "var:laneEnd"] }, (d) => {
  if (!d.get("var:reported")) return undefined;
  const end = d.get("var:laneEnd");
  return end === "blocked" ? "blocked" : end === "broken" ? "broken" : "finished";
});
