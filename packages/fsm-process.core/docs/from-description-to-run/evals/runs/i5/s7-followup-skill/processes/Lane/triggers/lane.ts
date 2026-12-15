import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
const ISSUE = "issue";
const RELEASE = "release";
const BRANCH = "branch";
const RELEASED = "released";
const HELD = "held";
const NOTHING = "nothing";
const GATE = "gate";
const FIRST = "firstPublish";
const TRUST = "trust404";
const OPENED = "opened";
const NONE = "none";

export const Next = observe({ watch: ["var:index", "var:issues"] }, (d) => {
  const issues = (d.get("var:issues") as unknown[] | undefined) ?? [];
  const index = (d.get("var:index") as number | undefined) ?? 0;
  return index < issues.length ? { event: "issue", assign: { route: ISSUE } } : { event: "allDone", assign: { route: RELEASE } };
});

export const RunIssue = observe({ watch: ["job:*", "var:issueKey", "var:index", "var:issues", "var:mergedIssues"] }, (d) => {
  const key = d.get("var:issueKey") as string | undefined;
  const job = key ? (d.get(`job:${key}`) as Job | undefined) : undefined;
  if (job?.status !== "done") return undefined;
  const index = (d.get("var:index") as number | undefined) ?? 0;
  const issue = ((d.get("var:issues") as { ref: string }[] | undefined) ?? [])[index];
  const merged = (d.get("var:mergedIssues") as string[] | undefined) ?? [];
  if (job.outcome?.event === "merged")
    return { event: "merged", assign: { index: index + 1, startFromMain: true, mergedIssues: [...merged, issue?.ref] } };
  return { event: "waiting", assign: { index: index + 1, startFromMain: false, openPr: issue?.ref } };
});

export const Blocked = observe({ watch: ["var:index", "var:issues"] }, (d) => {
  const issues = (d.get("var:issues") as unknown[] | undefined) ?? [];
  const index = (d.get("var:index") as number | undefined) ?? 0;
  return index < issues.length ? { event: "askBranch", assign: { route: BRANCH } } : { event: "noneLeft", assign: { route: RELEASE } };
});

export const AskBranch = observe({ watch: ["form:branch"] }, (d) => {
  const r = d.get("form:branch") as Request | undefined;
  if (r?.status === "declined") return { event: "stopped", assign: { stopped: true } };
  const branch = r?.status === "answered" ? r.answer?.value?.branch : undefined;
  return branch ? { event: "newBranch", assign: { currentBranch: branch, startFromMain: true } } : undefined;
});

export const VersionPr = observe({ watch: ["var:releaseState"] }, (d) => {
  const s = d.get("var:releaseState");
  if (s === OPENED) return "opened";
  return s === NONE ? { event: "nothingToRelease", assign: { releaseStatus: NOTHING } } : undefined;
});

export const ReleaseGate = observe({ watch: ["job:gate-release"] }, (d) =>
  (d.get("job:gate-release") as Job | undefined)?.status === "done" ? "gated" : undefined,
);

export const ReadReleaseGate = observe({ watch: ["var:gateRecord"] }, (d) => {
  const rec = d.get("var:gateRecord") as { cleared?: boolean } | undefined;
  if (!rec) return undefined;
  return rec.cleared ? "pass" : { event: "hold", assign: { holdReason: GATE } };
});

export const NewPackage = observe({ watch: ["var:newPackages", "state:visit"] }, (d) => {
  const pkgs = (d.get("var:newPackages") as string[] | undefined) ?? [];
  return pkgs.length ? { event: "firstPublish", assign: { holdReason: FIRST } } : "existing";
});

export const Publish = observe({ watch: ["var:publish"] }, (d) => {
  const p = d.get("var:publish");
  if (p === RELEASED) return { event: "released", assign: { releaseStatus: RELEASED } };
  return p === TRUST ? { event: "trustMissing", assign: { holdReason: TRUST } } : undefined;
});

export const HoldRelease = observe({ watch: ["var:holdComment"] }, (d) =>
  d.get("var:holdComment") ? { event: "held", assign: { releaseStatus: HELD } } : undefined,
);

export const Report = observe({ watch: ["var:reported"] }, (d) => (d.get("var:reported") ? "handedBack" : undefined));
