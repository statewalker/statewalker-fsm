// Lane's triggers. Agent states compare a stamp the agent returns with what the lane expects
// (the issue, the head SHA); counters and lists (position, pass, ledger, waiting) are kept here.
import { observe } from "@statewalker/fsm.process/triggers";

type Issue = { ref: string; title?: string; kind?: string };
type Handback = { repo?: string; pr?: number | string; headSha?: string; ticket?: string; ci?: string };
type Verdict = { decision?: string; fixes?: { row?: string; gateLine?: string }[]; steps?: string };
type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Wait = { ref: string; steps: string };

const GREEN = "green";
const ISSUE = "issue";
const VERSION = "version";
const DECISIONS = ["merge", "reverify", "waitOnHuman"];
const MAX_PASSES = 3;
const GATE_LINE = "<!-- gate:";
const STATUSES = { published: "published", firstPublish: "firstPublish", trustMissing: "trustMissing" };
const WHY_RED = "CI on the head is not green.";
const WHY_THREE = "A critical finding is still open after three passes.";
const WHY_VERDICT = "The verdict has no known decision, or a fix lacks its gate line.";
const WHY_NOT_MERGED = "The merge did not happen (no merge commit).";
const NOTE_EMPTY = "The branch name is empty.";
const NOTE_BLOCKED = "That branch has an open pull request; never restart a branch over an open pull request. Give another name.";
const NONE = "";
const DEFAULT_BRANCH = "claude/followup";
const STEPS_BRANCH = "Give the lane another branch name, then restart the rest of the lane on it.";

const holdRef = (stage: string | undefined, current: Issue | undefined, repo: string) =>
  stage === ISSUE ? current?.ref : stage === VERSION ? `${repo} version` : repo;

export const Prepare = observe({ watch: ["var:checkout", "file:/repo.md"] }, (d) =>
  d.get("var:checkout") && d.get("file:/repo.md") ? "prepared" : undefined,
);

export const NextIssue = observe(
  { watch: ["state:visit", "var:position", "var:issues", "var:ledger"] },
  (d) => {
    const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
    const position = (d.get("var:position") as number | undefined) ?? 0;
    const ledger = (d.get("var:ledger") as unknown[] | undefined) ?? [];
    if (position < issues.length) return { event: "nextIssue", assign: { current: issues[position], stage: ISSUE } };
    return ledger.length ? { event: "release", assign: { stage: VERSION } } : "nothingLanded";
  },
);

export const Fix = observe({ watch: ["var:fixedIssue", "var:handback", "var:current"] }, (d) => {
  const current = d.get("var:current") as Issue | undefined;
  if (!current || d.get("var:fixedIssue") !== current.ref) return undefined;
  const hb = d.get("var:handback") as Handback | undefined;
  if (hb?.ci !== GREEN || hb.ticket !== current.ref || !hb.headSha) return { event: "failed", assign: { why: WHY_RED } };
  return { event: "handedBack", assign: { pass: 1, why: NONE } };
});

export const Review = observe({ watch: ["var:reviewedHead", "var:handback"] }, (d) => {
  const head = (d.get("var:handback") as Handback | undefined)?.headSha;
  return head && d.get("var:reviewedHead") === head ? "reviewed" : undefined;
});

export const Judge = observe(
  { watch: ["var:judgedHead", "var:verdict", "var:handback", "var:pass", "var:stage"] },
  (d) => {
    const head = (d.get("var:handback") as Handback | undefined)?.headSha;
    if (!head || d.get("var:judgedHead") !== head) return undefined;
    const v = d.get("var:verdict") as Verdict | undefined;
    const pass = (d.get("var:pass") as number | undefined) ?? 1;
    if (!v || !DECISIONS.includes(v.decision ?? "") || (v.fixes ?? []).some((f) => !String(f.gateLine ?? "").startsWith(GATE_LINE)))
      return { event: "failed", assign: { why: WHY_VERDICT } };
    if (v.decision === "reverify")
      return pass >= MAX_PASSES ? { event: "waitOnHuman", assign: { why: WHY_THREE } } : "reverify";
    if (v.decision === "waitOnHuman") return { event: "waitOnHuman", assign: { why: v.steps ?? NONE } };
    return d.get("var:stage") === VERSION ? "mergeVersion" : "mergeIssue";
  },
);

export const Rework = observe({ watch: ["var:reworkedHead", "var:handback", "var:pass"] }, (d) => {
  const rh = d.get("var:reworkedHead") as string | undefined;
  const hb = d.get("var:handback") as Handback | undefined;
  if (!rh || hb?.headSha !== rh) return undefined;
  if (hb.ci !== GREEN) return { event: "failed", assign: { why: WHY_RED } };
  return { event: "reworked", assign: { pass: ((d.get("var:pass") as number | undefined) ?? 1) + 1 } };
});

export const Land = observe(
  { watch: ["var:landedIssue", "var:landed", "var:current", "var:ledger", "var:position"] },
  (d) => {
    const current = d.get("var:current") as Issue | undefined;
    if (!current || d.get("var:landedIssue") !== current.ref) return undefined;
    const landed = d.get("var:landed") as { mergeSha?: string } | undefined;
    if (!landed?.mergeSha) return { event: "failed", assign: { why: WHY_NOT_MERGED } };
    const ledger = (d.get("var:ledger") as unknown[] | undefined) ?? [];
    const position = (d.get("var:position") as number | undefined) ?? 0;
    return { event: "landed", assign: { ledger: [...ledger, landed], position: position + 1 } };
  },
);

export const VersionPr = observe({ watch: ["var:versionPr", "var:handback"] }, (d) => {
  const pr = d.get("var:versionPr");
  const hb = d.get("var:handback") as Handback | undefined;
  if (pr === undefined || pr === null || String(hb?.pr) !== String(pr)) return undefined;
  if (hb?.ci !== GREEN || !hb.headSha) return { event: "failed", assign: { why: WHY_RED } };
  return { event: "versionHandedBack", assign: { pass: 1, why: NONE } };
});

export const Release = observe({ watch: ["var:release", "var:waiting", "var:repo"] }, (d) => {
  const r = d.get("var:release") as { status?: string; steps?: string } | undefined;
  if (!r) return undefined;
  if (r.status === STATUSES.published) return "published";
  if (r.status === STATUSES.firstPublish || r.status === STATUSES.trustMissing) {
    const waiting = (d.get("var:waiting") as Wait[] | undefined) ?? [];
    const ref = `${d.get("var:repo")} release`;
    return { event: "held", assign: { waiting: [...waiting, { ref, steps: r.steps ?? r.status }] } };
  }
  return "failed";
});

export const Hold = observe(
  { watch: ["var:heldRef", "var:held", "var:stage", "var:current", "var:repo", "var:issues", "var:position", "var:waiting", "var:blockedBranches", "var:branch"] },
  (d) => {
    const stage = d.get("var:stage") as string | undefined;
    const repo = d.get("var:repo") as string;
    const expected = holdRef(stage, d.get("var:current") as Issue | undefined, repo);
    if (!expected || d.get("var:heldRef") !== expected) return undefined;
    const held = d.get("var:held") as { steps?: string; prLeftOpen?: boolean } | undefined;
    if (!held?.steps) return "failed";
    const waiting = [...((d.get("var:waiting") as Wait[] | undefined) ?? []), { ref: expected, steps: held.steps }];
    if (stage !== ISSUE) return { event: "laneStopped", assign: { waiting } };
    const position = ((d.get("var:position") as number | undefined) ?? 0) + 1;
    const left = ((d.get("var:issues") as Issue[] | undefined) ?? []).length > position;
    const blocked = (d.get("var:blockedBranches") as string[] | undefined) ?? [];
    const branch = (d.get("var:branch") as string | undefined) ?? DEFAULT_BRANCH;
    if (held.prLeftOpen && left)
      return { event: "askBranch", assign: { waiting, position, blockedBranches: [...blocked, branch], askNote: NONE } };
    return { event: "continue", assign: { waiting, position } };
  },
);

export const AskBranch = observe(
  { watch: ["form:branch", "var:blockedBranches", "var:issues", "var:position", "var:waiting"] },
  (d) => {
    const r = d.get("form:branch") as Request | undefined;
    if (r?.status === "declined") {
      const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
      const position = (d.get("var:position") as number | undefined) ?? 0;
      const waiting = (d.get("var:waiting") as Wait[] | undefined) ?? [];
      const rest = issues.slice(position).map((i) => ({ ref: i.ref, steps: STEPS_BRANCH }));
      return { event: "declined", assign: { waiting: [...waiting, ...rest] } };
    }
    if (r?.status !== "answered") return undefined;
    const branch = String(r.answer?.value?.branch ?? "").trim();
    const blocked = (d.get("var:blockedBranches") as string[] | undefined) ?? [];
    if (!branch) return { event: "unusable", facts: { reason: NOTE_EMPTY }, assign: { askNote: NOTE_EMPTY } };
    if (blocked.includes(branch)) return { event: "unusable", facts: { reason: NOTE_BLOCKED }, assign: { askNote: NOTE_BLOCKED } };
    return { event: "branchGiven", assign: { branch, askNote: NONE } };
  },
);

export const Report = observe({ watch: ["var:published", "var:waiting"] }, (d) => {
  if (!d.get("var:published")) return undefined;
  return ((d.get("var:waiting") as Wait[] | undefined) ?? []).length ? "waitingOnHuman" : "released";
});
