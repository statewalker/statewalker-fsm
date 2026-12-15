// Lane's triggers. Every agent state fires only on what this round produced: the agent echoes the
// round's `cursor` ("<ref> pass <n>") in its stamp output. `settled` keeps what became of each item.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Issue = { ref: string; title: string; kind: string; notes?: string };
type Item = { kind: string; ref: string; title?: string };
type Settled = Record<string, { status: string; pr?: string; prOpen?: boolean; steps?: string; fixed?: string[]; versions?: string }>;
type Filed = { ref: string; title: string };

const ISSUE = "issue";
const RELEASE = "release";
const MERGED = "merged";
const WAITING = "waitingOnHuman";
const LAND = "land";
const PUBLISH = "publish";
const ASK = "ask";
const GO_ON = "go on";
const MAX_PASSES = 3;

const union = (a: Filed[] | undefined, b: Filed[] | undefined): Filed[] => {
  const out = [...(a ?? [])];
  for (const f of b ?? []) if (f?.ref && !out.some((o) => o.ref === f.ref)) out.push(f);
  return out;
};

export const Prepare = observe({ watch: ["var:releaseMechanics", "var:deferredBugs"], }, (d) =>
  d.get("var:releaseMechanics") && Array.isArray(d.get("var:deferredBugs")) ? "prepared" : undefined,
);

export const NextItem = observe({ watch: ["state:visit", "var:issues", "var:settled", "var:repo"] }, (d) => {
  const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
  const settled = (d.get("var:settled") as Settled | undefined) ?? {};
  const next = issues.find((i) => !settled[i.ref]);
  if (next) {
    const item = { kind: ISSUE, ref: next.ref, title: next.title, issueKind: next.kind, notes: next.notes ?? "" };
    return { event: "nextIssue", assign: { item, pass: 1, cursor: `${next.ref} pass 1` } };
  }
  const repo = d.get("var:repo") as string;
  const anyMerged = Object.values(settled).some((s) => s.status === MERGED);
  const releaseRef = `${repo} release`;
  if (anyMerged && !settled[releaseRef]) {
    return { event: "nextRelease", assign: { item: { kind: RELEASE, ref: releaseRef, title: "version packages" }, pass: 1, cursor: `${releaseRef} pass 1` } };
  }
  return "finished";
});

export const Work = observe({ watch: ["var:workedOf", "var:handback", "var:cursor", "var:filed", "var:allFiled"] }, (d) => {
  if (!d.get("var:handback") || d.get("var:workedOf") !== d.get("var:cursor")) return undefined;
  return { event: "handedBack", assign: { allFiled: union(d.get("var:allFiled") as Filed[], d.get("var:filed") as Filed[]) } };
});

export const Review = observe({ watch: ["var:reviewedOf", "var:findings", "var:cursor", "var:filed", "var:allFiled"] }, (d) => {
  if (!Array.isArray(d.get("var:findings")) || d.get("var:reviewedOf") !== d.get("var:cursor")) return undefined;
  return { event: "reviewed", assign: { allFiled: union(d.get("var:allFiled") as Filed[], d.get("var:filed") as Filed[]) } };
});

export const Judge = observe({ watch: ["var:judgedOf", "var:verdict", "var:cursor", "var:pass", "var:item"] }, (d) => {
  const verdict = d.get("var:verdict") as { decision?: string; findings?: { id: string; severity: string; reason: string }[] } | undefined;
  if (!verdict?.decision || d.get("var:judgedOf") !== d.get("var:cursor")) return undefined;
  const pass = (d.get("var:pass") as number | undefined) ?? 1;
  const item = d.get("var:item") as Item;
  if (verdict.decision === "merge") return "merge";
  if (verdict.decision === "reverify") {
    const open = (verdict.findings ?? []).filter((f) => f.severity === "critical").map((f) => f.id).join(", ");
    if (pass >= MAX_PASSES) {
      return { event: "waitingOnHuman", assign: { why: `Critical finding still open after ${MAX_PASSES} passes: ${open}.` } };
    }
    return {
      event: "reverify",
      facts: { reason: `Pass ${pass} left critical findings open: ${open}.` },
      assign: { pass: pass + 1, cursor: `${item.ref} pass ${pass + 1}` },
    };
  }
  return { event: "waitingOnHuman", assign: { why: "The judge sent the pull request to a human." } };
});

export const FixFindings = observe({ watch: ["var:fixedOf", "var:handback", "var:cursor", "var:filed", "var:allFiled"] }, (d) => {
  if (!d.get("var:handback") || d.get("var:fixedOf") !== d.get("var:cursor")) return undefined;
  return { event: "fixed", assign: { allFiled: union(d.get("var:allFiled") as Filed[], d.get("var:filed") as Filed[]) } };
});

export const MergeKind = observe({ watch: ["state:visit", "var:item"] }, (d) => {
  const item = d.get("var:item") as Item | undefined;
  if (!item) return undefined;
  return item.kind === RELEASE ? { event: "releaseMerge", assign: { mergeRoute: PUBLISH } } : { event: "issueMerge", assign: { mergeRoute: LAND } };
});

export const Land = observe({ watch: ["var:landedOf", "var:landed", "var:cursor", "var:item", "var:settled", "var:verdict"] }, (d) => {
  const landed = d.get("var:landed") as { pr: string } | undefined;
  if (!landed || d.get("var:landedOf") !== d.get("var:cursor")) return undefined;
  const item = d.get("var:item") as Item;
  const verdict = d.get("var:verdict") as { findings?: { id: string; severity: string; fix?: string }[] } | undefined;
  const fixed = (verdict?.findings ?? []).filter((f) => f.fix).map((f) => `${f.id} (${f.severity}): ${f.fix}`);
  const settled = { ...((d.get("var:settled") as Settled) ?? {}), [item.ref]: { status: MERGED, pr: landed.pr, fixed } };
  return { event: "landed", assign: { settled } };
});

export const Publish = observe({ watch: ["var:publishedOf", "var:release", "var:cursor", "var:item", "var:settled", "var:handback"] }, (d) => {
  const release = d.get("var:release") as { status: string; versions?: string; steps?: string } | undefined;
  if (!release?.status || d.get("var:publishedOf") !== d.get("var:cursor")) return undefined;
  const item = d.get("var:item") as Item;
  const pr = (d.get("var:handback") as { pr?: string } | undefined)?.pr;
  const settled = { ...((d.get("var:settled") as Settled) ?? {}), [item.ref]: { status: release.status, pr, steps: release.steps, versions: release.versions } };
  if (release.status === "firstPublish") return { event: "firstPublish", assign: { settled } };
  if (release.status === "trustMissing") return { event: "trustMissing", assign: { settled } };
  if (release.status === "released") return { event: "released", assign: { settled } };
  return undefined;
});

export const Park = observe({ watch: ["var:parkedOf", "var:waiting", "var:cursor", "var:item", "var:settled", "var:branch", "var:blockedBranches"] }, (d) => {
  const waiting = d.get("var:waiting") as { pr?: string; prOpen?: boolean; steps?: string } | undefined;
  if (!waiting || d.get("var:parkedOf") !== d.get("var:cursor")) return undefined;
  const item = d.get("var:item") as Item;
  const settled = { ...((d.get("var:settled") as Settled) ?? {}), [item.ref]: { status: WAITING, pr: waiting.pr, prOpen: !!waiting.prOpen, steps: waiting.steps } };
  const blocked = (d.get("var:blockedBranches") as string[] | undefined) ?? [];
  const branch = (d.get("var:branch") as string | undefined) ?? "claude/followup";
  return { event: "parked", assign: { settled, blockedBranches: waiting.prOpen ? [...blocked, branch] : blocked } };
});

export const AfterPark = observe({ watch: ["state:visit", "var:settled", "var:issues", "var:item"] }, (d) => {
  const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
  const settled = (d.get("var:settled") as Settled | undefined) ?? {};
  const item = d.get("var:item") as Item | undefined;
  const remaining = issues.filter((i) => !settled[i.ref]);
  const blocking = item?.kind === ISSUE && settled[item.ref]?.prOpen;
  return remaining.length && blocking ? { event: "askBranch", assign: { parkRoute: ASK } } : { event: "goOn", assign: { parkRoute: GO_ON } };
});

export const AskBranch = observe({ watch: ["form:branch", "var:blockedBranches"] }, (d) => {
  const r = d.get("form:branch") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { stopped: true } };
  if (r?.status !== "answered") return undefined;
  const name = String(r.answer?.value?.branch ?? "").trim();
  const blocked = (d.get("var:blockedBranches") as string[] | undefined) ?? [];
  if (!name || blocked.includes(name)) {
    return { event: "unusable", facts: { reason: `Branch "${name}" is blocked by an open pull request; name a branch no open pull request uses.` } };
  }
  return { event: "branchGiven", assign: { branch: name } };
});

export const Report = observe({ watch: ["var:laneStatus"] }, (d) => (d.get("var:laneStatus") ? "laneDone" : undefined));
