// Lane's triggers: per issue in order, the gate on every handback, then the release.
import { observe } from "@statewalker/fsm.process/triggers";

const SHA = /^[0-9a-f]{40}$/;
const DECISIONS = ["merge", "reverify", "reproduce", "waitingOnHuman"];
const CLASSES = ["a", "b", "c", "d", "e"];
const SEVERITIES = ["low", "medium", "high", "critical"];
const REASONS = ["firstPublish", "noTrustedPublisher"];
const GREEN = "green";
const MERGE = "merge";
const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const sha = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "").toLowerCase();
const yes = (v: unknown) => v === true || v === "true";
const list = (v: unknown) => {
  const x = parse(v);
  return Array.isArray(x) ? x : [];
};

// Per item in order: the position over the lane's issues (0 on entry, raised by the merge).
export const Pick = observe({ watch: ["var:issues", "var:position"] }, (d) => {
  const issues = list(d.get("var:issues"));
  const position = Number(d.get("var:position") ?? 0);
  return position < issues.length
    ? { event: "next", assign: { current: issues[position], kind: "issue" } }
    : { event: "done", assign: { kind: "release" } };
});

function handbackProblems(h: any): string[] {
  const out: string[] = [];
  if (!h || typeof h !== "object") return ["handback is missing"];
  if (!(Number(h.pr) > 0)) out.push("handback.pr is not a pull request number");
  if (!SHA.test(sha(h.headSha))) out.push("handback.headSha is not a 40-character SHA");
  if (String(h.ci ?? "").toLowerCase() !== GREEN) out.push(`CI on the head is ${h.ci}, not green`);
  return out;
}
// A new gate starts with the reviewer's and the judge's outputs cleared, so silence fails instead of repeating.
const freshGate = { passes: 0, judgeTries: 0, lastReviewed: undefined, verdict: undefined, findings: undefined, reviewedSha: undefined, testEvidence: undefined };

// A handback after an outside effect (a pull request opened): a wrong one fails at once.
export const Fix = observe({ watch: ["var:handback", "var:current", "var:filed", "var:filedAll"] }, (d) => {
  const h = parse(d.get("var:handback")) as any;
  const current = d.get("var:current") as any;
  const problems = handbackProblems(h);
  if (h && String(h.issue) !== String(current?.ref)) problems.push(`handback names ${h.issue}, not ${current?.ref}`);
  if (h && !yes(h.claimed)) problems.push(`${current?.ref} carries no claim`);
  if (problems.length) return { event: "failed", facts: { reason: `Check: ${problems.join("; ")}.` } };
  return { event: "handedBack", assign: { ...freshGate, filedAll: [...list(d.get("var:filedAll")), ...list(d.get("var:filed"))] } };
});

export const VersionPr = observe({ watch: ["var:handback"] }, (d) => {
  const h = parse(d.get("var:handback")) as any;
  const problems = handbackProblems(h);
  if (h && !/version packages/i.test(String(h.title ?? ""))) problems.push(`the pull request is "${h.title}", not version packages`);
  if (problems.length) return { event: "failed", facts: { reason: `Check: ${problems.join("; ")}.` } };
  return { event: "handedBack", assign: freshGate };
});

// The reviewer read the head handed back; every finding carries the fields the judgment reads.
export const Review = observe({ watch: ["var:findings", "var:reviewedSha", "var:testEvidence", "var:handback", "var:passes"] }, (d) => {
  const raw = d.get("var:findings");
  if (raw === undefined) return undefined;
  const findings = list(raw);
  const h = parse(d.get("var:handback")) as any;
  const problems: string[] = [];
  if (!Array.isArray(parse(raw))) problems.push("findings is not a list");
  if (sha(d.get("var:reviewedSha")) !== sha(h?.headSha)) problems.push(`reviewedSha ${sha(d.get("var:reviewedSha"))} is not the head ${sha(h?.headSha)}`);
  if (!["production", "direct"].includes(String(d.get("var:testEvidence") ?? "").replace(/["'\s]/g, "")))
    problems.push("testEvidence is not production or direct");
  for (const f of findings) {
    if (!f.id) problems.push("a finding has no id");
    if (!CLASSES.includes(String(f.class))) problems.push(`${f.id}: class ${f.class} is not a to e`);
    if (!SEVERITIES.includes(String(f.severity))) problems.push(`${f.id}: severity ${f.severity} is not low, medium, high or critical`);
  }
  if (problems.length) return { event: "failed", facts: { reason: `Check: ${problems.join("; ")}.` } };
  return { event: "reviewed", assign: { passes: Number(d.get("var:passes") ?? 0) + 1, lastReviewed: sha(d.get("var:reviewedSha")) } };
});

// The rubric, as problems: authority → class d, fail-open → at least high, no merge over a critical, direct tests → reproduce.
function verdictProblems(v: any, findings: any[], evidence: string): string[] {
  const out: string[] = [];
  if (!v || typeof v !== "object") return ["verdict is missing"];
  if (!DECISIONS.includes(String(v.decision))) return [`decision ${v.decision} is not merge, reverify, reproduce or waitingOnHuman`];
  const judged: any[] = Array.isArray(v.findings) ? v.findings : [];
  for (const f of findings) {
    const j = judged.find((x) => String(x.id) === String(f.id));
    if (!j) {
      out.push(`${f.id} is not judged`);
      continue;
    }
    if (!String(j.reason ?? "").trim()) out.push(`${f.id} has no reason`);
    if (yes(f.grantsAuthority) && j.class !== "d") out.push(`${f.id} newly grants authority: class d, not ${j.class}`);
    if (yes(f.failsOpen) && !["high", "critical"].includes(j.severity)) out.push(`${f.id} fails open: at least high, not ${j.severity}`);
  }
  const critical = judged.some((j) => j.severity === "critical");
  if (v.decision === MERGE && critical) out.push("a critical finding is open: re-verify after its fix, not merge");
  if (v.decision === "reverify" && !critical) out.push("re-verify needs a critical finding");
  if (evidence === "direct" && ["merge", "reverify"].includes(v.decision)) out.push("the tests call the code directly: ask the reviewer to reproduce through the shipped dependencies");
  if (v.decision === MERGE)
    for (const j of judged.filter((x) => ["high", "critical"].includes(x.severity) || x.fix)) {
      if (!String(j.recordRow ?? "").trim()) out.push(`${j.id} has no record row`);
      if (!/^<!-- gate: .+ -->$/.test(String(j.gateLine ?? "").trim())) out.push(`${j.id}'s gate line is not <!-- gate: ... -->`);
    }
  return out;
}

// A judgment with no outside effect: sent back with the rubric's fault, the third failure fails the gate.
export const Judge = observe({ watch: ["var:verdict", "var:findings", "var:testEvidence", "var:judgeTries"] }, (d) => {
  const raw = d.get("var:verdict");
  if (raw === undefined) return undefined;
  const problems = verdictProblems(parse(raw), list(d.get("var:findings")), String(d.get("var:testEvidence") ?? "").replace(/["'\s]/g, ""));
  if (!problems.length) return { event: "judged", assign: { judgeTries: 0, gateVerdict: parse(raw) } };
  const tries = Number(d.get("var:judgeTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "failed", facts: { reason } } : { event: "rejudge", facts: { reason }, assign: { judgeTries: tries } };
});

// A decision from data: the decision, and the passes bound ("at most three passes").
export const Verdict = observe({ watch: ["var:gateVerdict", "var:passes"] }, (d) => {
  const decision = String((d.get("var:gateVerdict") as any)?.decision ?? "");
  const passes = Number(d.get("var:passes") ?? 0);
  if (decision === MERGE) return { event: "approved", assign: { gateEnd: "approved" } };
  if (decision === "waitingOnHuman" || passes >= 3) return { event: "human", assign: { gateEnd: "human" } };
  return decision === "reverify" ? { event: "reverify", assign: { gateEnd: "" } } : { event: "reproduce", assign: { gateEnd: "" } };
});

// A revision must change the head (pushed after an outside effect: a wrong one fails at once).
export const Refix = observe({ watch: ["var:handback", "var:lastReviewed", "var:filed", "var:filedAll"] }, (d) => {
  const h = parse(d.get("var:handback")) as any;
  const problems = handbackProblems(h);
  if (h && sha(h.headSha) === sha(d.get("var:lastReviewed"))) problems.push("the head did not change: no fix was pushed");
  if (problems.length) return { event: "failed", facts: { reason: `Check: ${problems.join("; ")}.` } };
  return {
    event: "handedBack",
    assign: { findings: undefined, reviewedSha: undefined, testEvidence: undefined, verdict: undefined, judgeTries: 0, filedAll: [...list(d.get("var:filedAll")), ...list(d.get("var:filed"))] },
  };
});

// A decision from data: the version pull request goes through the lane's fixes first when the verdict lists any.
const toFix = (v: any) => (v?.findings ?? []).filter((j: any) => ["high", "critical"].includes(j.severity) || j.fix || j.recordRow);
export const Route = observe({ watch: ["var:kind", "var:gateVerdict"] }, (d) => {
  if (d.get("var:kind") !== "release") return { event: "issue", assign: { routed: "issue" } };
  return toFix(d.get("var:gateVerdict")).length ? { event: "releaseFix", assign: { routed: "releaseFix" } } : { event: "release", assign: { routed: "release" } };
});

// The lane's fixes on the version pull request: a new head, CI green, every listed finding fixed, the record posted.
export const ReleaseFix = observe({ watch: ["var:handback", "var:releaseFixed", "var:lastReviewed", "var:gateVerdict", "var:filed", "var:filedAll"] }, (d) => {
  const h = parse(d.get("var:handback")) as any;
  const r = parse(d.get("var:releaseFixed")) as any;
  const problems = handbackProblems(h);
  if (h && sha(h.headSha) === sha(d.get("var:lastReviewed"))) problems.push("the head did not change: no fix was pushed");
  if (!yes(r?.recordPosted)) problems.push("the record was not posted");
  for (const j of toFix(d.get("var:gateVerdict"))) if (!(r?.fixedFindings ?? []).includes(j.id)) problems.push(`${j.id} was not fixed`);
  if (problems.length) return { event: "failed", facts: { reason: `Check: ${problems.join("; ")}.` } };
  return { event: "fixed", assign: { filedAll: [...list(d.get("var:filedAll")), ...list(d.get("var:filed"))] } };
});

// The lane's merge or hold, after outside effects: a wrong one fails at once.
export const Apply = observe(
  { watch: ["var:landed", "var:waiting", "var:gateEnd", "var:gateVerdict", "var:handback", "var:current", "var:kind", "var:filed", "var:filedAll", "var:rows", "var:position"] },
  (d) => {
    const h = parse(d.get("var:handback")) as any;
    const current = d.get("var:current") as any;
    const filedAll = [...list(d.get("var:filedAll")), ...list(d.get("var:filed"))];
    const problems: string[] = [];
    if (d.get("var:gateEnd") === "approved") {
      const l = parse(d.get("var:landed")) as any;
      if (!l) return { event: "failed", facts: { reason: "Check: landed is missing." } };
      if (String(l.issue) !== String(current?.ref)) problems.push(`landed names ${l.issue}, not ${current?.ref}`);
      if (Number(l.pr) !== Number(h?.pr)) problems.push(`landed names pull request ${l.pr}, not ${h?.pr}`);
      if (!SHA.test(sha(l.mergeSha))) problems.push("landed.mergeSha is not a 40-character SHA");
      if (!yes(l.recordPosted)) problems.push("the record was not posted");
      if (!yes(l.closed)) problems.push(`${current?.ref} was not closed`);
      const fixes = toFix(d.get("var:gateVerdict"));
      for (const j of fixes) if (!(l.fixedFindings ?? []).includes(j.id)) problems.push(`${j.id} was not fixed before merging`);
      if (problems.length) return { event: "failed", facts: { reason: `Check: ${problems.join("; ")}.` } };
      const row = { issue: current.ref, pr: Number(l.pr), mergeSha: sha(l.mergeSha), fixedFindings: l.fixedFindings ?? [] };
      return { event: "merged", assign: { position: Number(d.get("var:position") ?? 0) + 1, rows: [...list(d.get("var:rows")), row], filedAll } };
    }
    const w = parse(d.get("var:waiting")) as any;
    if (!w) return { event: "failed", facts: { reason: "Check: waiting is missing." } };
    if (Number(w.pr) !== Number(h?.pr)) problems.push(`waiting names pull request ${w.pr}, not ${h?.pr}`);
    if (!String(w.steps ?? "").trim()) problems.push("waiting has no steps");
    if (d.get("var:kind") === "issue" && String(w.ref) !== String(current?.ref)) problems.push(`waiting names ${w.ref}, not ${current?.ref}`);
    if (problems.length) return { event: "failed", facts: { reason: `Check: ${problems.join("; ")}.` } };
    return { event: "held", assign: { filedAll } };
  },
);

// The release: npm view, not a green job, proves a version; a brand-new package keeps its version pull request open.
export const Publish = observe({ watch: ["var:releaseResult", "var:release"] }, (d) => {
  const r = parse(d.get("var:releaseResult")) as any;
  if (!r) return undefined;
  const packages: string[] = (d.get("var:release") as any)?.packages ?? [];
  const problems: string[] = [];
  const waiting: any[] = Array.isArray(r.waiting) ? r.waiting : [];
  for (const p of packages) {
    const w = waiting.find((x) => x.package === p);
    if (w) {
      if (!REASONS.includes(w.reason)) problems.push(`${p}: reason ${w.reason} is not firstPublish or noTrustedPublisher`);
      if (!String(w.steps ?? "").trim()) problems.push(`${p} waits without steps`);
      if (w.reason === "firstPublish" && yes(r.merged)) problems.push(`${p} is brand-new: the version pull request must stay open`);
      if (w.reason === "noTrustedPublisher" && !(/npm trust github/.test(w.steps) && /re-run the failed publish job/i.test(w.steps)))
        problems.push(`${p}: the steps must give the npm trust github commands and re-run the failed publish job`);
    } else if (!r.versions?.[p] || String(r.npmView?.[p]) !== String(r.versions[p])) problems.push(`${p}: npm view does not confirm ${r.versions?.[p]}`);
  }
  if ((r.status === "released") !== (waiting.length === 0)) problems.push(`status ${r.status} with ${waiting.length} waiting`);
  return problems.length ? { event: "failed", facts: { reason: `Check: ${problems.join("; ")}.` } } : "published";
});

export const Report = observe({ watch: ["var:laneStatus"] }, (d) => {
  const s = d.get("var:laneStatus");
  return s === "blocked" ? "blocked" : s === "finished" ? "finished" : undefined;
});
