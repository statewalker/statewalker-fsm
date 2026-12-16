// Lane's triggers. `log` (per issue: pr, status, fixed findings, filed issues) and the counters
// (`position`, `passes`, `judgeTries`) are assigned here. Judge's rubric check sends the verdict back
// (three tries); Implement, Fix, Land and VersionPR check steps with an outside effect and fail at once.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Finding = {
  id: string;
  title?: string;
  claimedSeverity?: string;
  failsOpen?: boolean;
  grantsAuthority?: boolean;
  productionPath?: boolean;
};
type Entry = { ref: string; pr?: number; status: string; findingsFixed: { id: string; title?: string }[]; filed: string[] };

const parse = (v: unknown): any => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};
const list = (v: unknown): any[] => {
  const p = parse(v);
  return Array.isArray(p) ? p : [];
};
const norm = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");
const isSha = (v: unknown) => /^[0-9a-f]{40}$/.test(norm(v));
const num = (v: unknown) => Number(norm(v).replace(/^#/, ""));
const SEVERITIES = ["critical", "high", "medium", "low", "belowGate"];
const DECISIONS = ["merge", "fix", "fixCritical", "reproduce", "waitingOnHuman"];

/** The log with one issue's entry changed. */
function logWith(log: unknown, ref: string, change: Partial<Entry>) {
  const all = { ...((parse(log) as Record<string, Entry>) ?? {}) };
  const old = all[ref] ?? { ref, status: "started", findingsFixed: [], filed: [] };
  all[ref] = { ...old, ...change };
  return all;
}

/** What breaks the rubric (merging.md, as the source states it) or the verdict's form. */
function judgeProblem(v: any, findings: Finding[]) {
  if (!v || !DECISIONS.includes(v.decision)) return `the decision must be one of ${DECISIONS.join(", ")}`;
  const judged = list(v.findings);
  for (const f of findings) {
    const j = judged.find((x) => norm(x.id) === norm(f.id));
    if (!j) return `finding ${f.id} is not judged`;
    if (!SEVERITIES.includes(j.severity)) return `finding ${f.id} has no severity from ${SEVERITIES.join(", ")}`;
    if (!String(j.reason ?? "").trim()) return `finding ${f.id} has no reason`;
    if (f.grantsAuthority && j.severity !== "critical")
      return `finding ${f.id} newly grants authority to requests that did not have it: that is class d, critical`;
    if (f.failsOpen && ["medium", "low", "belowGate"].includes(j.severity))
      return `finding ${f.id} fails open: a below-the-gate note that fails open is high`;
  }
  const sev = judged.map((j) => j.severity);
  const offPath = findings.some((f) => f.productionPath === false);
  if (offPath && !["reproduce", "waitingOnHuman"].includes(v.decision))
    return "a finding's evidence skips the production path: ask the reviewer to reproduce it through the shipped dependencies";
  if (sev.includes("critical") && !["fixCritical", "waitingOnHuman", "reproduce"].includes(v.decision))
    return "a critical finding needs a fix and a re-verification";
  if (!sev.includes("critical") && (sev.includes("high") || sev.includes("medium")) && !["fix", "waitingOnHuman", "reproduce"].includes(v.decision))
    return "a high or medium finding needs a fix before merging";
  if (v.decision === "fix" || v.decision === "fixCritical") {
    const fixes = list(v.fixes);
    if (!fixes.length) return "the verdict asks for a fix but lists none";
    for (const x of fixes) {
      if (!String(x.row ?? "").trim()) return `fix ${x.id} has no record row`;
      if (!/^<!-- gate: .+ -->$/.test(String(x.gateLine ?? "").trim())) return `fix ${x.id} has no \`<!-- gate: ... -->\` line`;
    }
  }
  return undefined;
}

export const Pick = observe({ watch: ["var:issues", "var:position", "var:log", "var:repo"] }, (d) => {
  const issues = list(d.get("var:issues"));
  const pos = (d.get("var:position") as number | undefined) ?? 0;
  if (pos < issues.length)
    return { event: "next", assign: { current: issues[pos], kind: "issue", passes: 0, judgeTries: 0, holdReason: "" } };
  const merged = Object.values((parse(d.get("var:log")) as Record<string, Entry>) ?? {}).some((e) => e.status === "merged");
  const repo = d.get("var:repo") as string;
  return merged
    ? {
        event: "done",
        assign: { kind: "release", current: { ref: `${repo} version PR`, kind: "release" }, passes: 0, judgeTries: 0, holdReason: "" },
      }
    : { event: "noneMerged", assign: { releaseStatus: "none" } };
});

export const Implement = observe(
  { watch: ["var:pr", "var:headSha", "var:ci", "var:filed", "var:blocker", "var:current", "var:log"] },
  (d) => {
    const ci = norm(d.get("var:ci")).toLowerCase();
    if (!ci) return undefined;
    const cur = d.get("var:current") as { ref: string };
    const pr = num(d.get("var:pr"));
    const filed = list(d.get("var:filed")).map(String);
    if (ci === "red")
      return {
        event: "ciRed",
        assign: {
          holdReason: String(d.get("var:blocker") ?? "").trim() || `CI stays red on PR #${pr}: a human must look at the failing job.`,
          log: logWith(d.get("var:log"), cur.ref, { pr, filed }),
        },
      };
    if (ci === "green" && pr > 0 && isSha(d.get("var:headSha")))
      return {
        event: "handedBack",
        assign: { log: logWith(d.get("var:log"), cur.ref, { pr, filed }) },
      };
    return { event: "failed", assign: { holdReason: `The handback of ${cur.ref} misses its PR or head SHA: a human must finish it.` } };
  },
);

export const Review = observe(
  { watch: ["var:findings", "var:reviewedSha", "var:reviewFiled", "var:passes", "var:current", "var:log"] },
  (d) => {
    const raw = d.get("var:findings");
    if (raw === undefined || d.get("var:reviewedSha") === undefined) return undefined;
    if (!Array.isArray(parse(raw))) return "failed";
    const cur = d.get("var:current") as { ref: string };
    const filed = list(d.get("var:reviewFiled")).map(String);
    const log = parse(d.get("var:log")) as Record<string, Entry> | undefined;
    const old = log?.[cur.ref]?.filed ?? [];
    return {
      event: "reviewed",
      assign: {
        passes: ((d.get("var:passes") as number | undefined) ?? 0) + 1,
        ...(filed.length ? { log: logWith(log, cur.ref, { filed: [...new Set([...old, ...filed])] }) } : {}),
      },
    };
  },
);

export const Judge = observe(
  { watch: ["var:verdict", "var:findings", "var:passes", "var:judgeTries", "var:current", "var:pr"] },
  (d) => {
    const v = parse(d.get("var:verdict"));
    if (v === undefined) return undefined;
    const cur = d.get("var:current") as { ref: string };
    const findings = list(d.get("var:findings")) as Finding[];
    const problem = judgeProblem(v, findings);
    const tries = (d.get("var:judgeTries") as number | undefined) ?? 0;
    if (problem) {
      if (tries >= 2) return { event: "failed", assign: { holdReason: `The gate on ${cur.ref} could not be judged by the rubric (${problem}): a human must judge it.` } };
      return { event: "rejudge", facts: { reason: problem }, assign: { judgeTries: tries + 1 } };
    }
    const verdictRef = cur.ref;
    const passes = (d.get("var:passes") as number | undefined) ?? 1;
    if ((v.decision === "fixCritical" || v.decision === "reproduce") && passes >= 3) {
      const open = list(v.findings)
        .filter((j) => j.severity === "critical" || v.decision === "reproduce")
        .map((j) => `${j.id} (${j.reason})`)
        .join("; ");
      return {
        event: "waitingOnHuman",
        assign: {
          verdictRef,
          judgeTries: 0,
          holdReason: `A critical finding is still open after three gate passes on PR #${num(d.get("var:pr"))}: ${open}. Decide whether to fix it by hand and re-run the gate, or close the PR.`,
        },
      };
    }
    if (v.decision === "waitingOnHuman")
      return {
        event: "waitingOnHuman",
        assign: { verdictRef, judgeTries: 0, holdReason: String(v.steps ?? "").trim() || `The gate left PR #${num(d.get("var:pr"))} to a human.` },
      };
    if (v.decision === "reproduce")
      return {
        event: "reproduce",
        facts: { reason: String(v.reproduce ?? "").trim() || "Reproduce the finding through the shipped dependencies, not by calling the handler directly." },
        assign: { verdictRef, judgeTries: 0 },
      };
    if (v.decision === "fixCritical") return { event: "fixCritical", assign: { verdictRef, judgeTries: 0 } };
    if (v.decision === "fix") return { event: "fix", assign: { verdictRef, judgeTries: 0 } };
    return { event: "merge", assign: { verdictRef, judgeTries: 0 } };
  },
);

export const Fix = observe(
  { watch: ["var:headSha", "var:fixCi", "var:blocker", "var:verdict", "var:current", "var:log", "var:pr", "var:findings"] },
  (d) => {
    const ci = norm(d.get("var:fixCi")).toLowerCase();
    if (!ci) return undefined;
    const cur = d.get("var:current") as { ref: string };
    const pr = num(d.get("var:pr"));
    if (ci === "red")
      return { event: "ciRed", assign: { holdReason: String(d.get("var:blocker") ?? "").trim() || `CI is red on PR #${pr} after the gate's fixes.` } };
    if (ci !== "green" || !isSha(d.get("var:headSha")))
      return { event: "failed", assign: { holdReason: `The fixes for ${cur.ref} came back without a green head: a human must finish them.` } };
    const v = parse(d.get("var:verdict"));
    const findings = list(d.get("var:findings")) as Finding[];
    const log = parse(d.get("var:log")) as Record<string, Entry> | undefined;
    const old = log?.[cur.ref]?.findingsFixed ?? [];
    const fixed = list(v?.fixes)
      .map((x) => ({ id: String(x.id), title: findings.find((f) => norm(f.id) === norm(x.id))?.title ?? "" }))
      .filter((x) => !old.some((o) => o.id === x.id));
    const assign = { log: logWith(log, cur.ref, { findingsFixed: [...old, ...fixed] }) };
    return v?.decision === "fixCritical" ? { event: "reverify", assign } : { event: "fixedForMerge", assign };
  },
);

export const AfterGate = observe({ watch: ["var:kind"] }, (d) =>
  d.get("var:kind") === "release" ? { event: "releaseReady", assign: { releaseStatus: "ready" } } : "land",
);

export const Land = observe({ watch: ["var:landed", "var:current", "var:log", "var:position", "var:pr"] }, (d) => {
  const l = parse(d.get("var:landed"));
  if (l === undefined) return undefined;
  const cur = d.get("var:current") as { ref: string };
  if (l?.recordPosted === true && l?.merged === true && l?.closed === true)
    return {
      event: "landed",
      assign: {
        position: ((d.get("var:position") as number | undefined) ?? 0) + 1,
        log: logWith(d.get("var:log"), cur.ref, { status: "merged" }),
      },
    };
  return {
    event: "failed",
    assign: { holdReason: `PR #${num(d.get("var:pr"))} passed the gate but its record, merge or close did not happen: post the record, merge with the expected head, close ${cur.ref}.` },
  };
});

export const Hold = observe(
  { watch: ["var:waitingItems", "var:current", "var:kind", "var:position", "var:issues", "var:log", "var:pr"] },
  (d) => {
    const cur = d.get("var:current") as { ref: string };
    const items = list(d.get("var:waitingItems"));
    if (!items.some((i) => i.ref === cur.ref)) return undefined;
    if (d.get("var:kind") === "release") return { event: "releaseHeld", assign: { releaseStatus: "held" } };
    const pos = ((d.get("var:position") as number | undefined) ?? 0) + 1;
    const log = logWith(d.get("var:log"), cur.ref, { status: "waiting" });
    return pos < list(d.get("var:issues")).length
      ? { event: "blockedWithRest", assign: { position: pos, log, askNote: "" } }
      : { event: "blockedLast", assign: { position: pos, log } };
  },
);

export const AskBranch = observe(
  { watch: ["form:branch", "var:branch", "var:issues", "var:position", "var:log"] },
  (d) => {
    const r = d.get("form:branch") as Request | undefined;
    if (!r) return undefined;
    if (r.status === "declined") {
      const pos = (d.get("var:position") as number | undefined) ?? 0;
      let log = parse(d.get("var:log"));
      for (const i of list(d.get("var:issues")).slice(pos)) log = logWith(log, i.ref, { status: "notStarted" });
      return { event: "stopped", assign: { laneStopped: true, releaseStatus: "stopped", log } };
    }
    if (r.status !== "answered") return undefined;
    const name = String(r.answer?.value?.branch ?? "").trim();
    const blocked = String(d.get("var:branch") ?? "");
    if (!name || name === blocked)
      return {
        event: "unusable",
        assign: { askNote: `"${name}" is the branch the open pull request blocks: give another branch name.` },
      };
    return { event: "newBranch", assign: { branch: name, askNote: "" } };
  },
);

export const VersionPR = observe(
  { watch: ["var:versionCi", "var:pr", "var:headSha", "var:blocker", "var:repo", "var:log"] },
  (d) => {
    const ci = norm(d.get("var:versionCi")).toLowerCase();
    if (!ci) return undefined;
    const pr = num(d.get("var:pr"));
    if (ci === "red")
      return {
        event: "ciRed",
        assign: {
          holdReason: String(d.get("var:blocker") ?? "").trim() || `CI is red on version PR #${pr}.`,
          log: logWith(d.get("var:log"), `${d.get("var:repo")} version PR`, { pr }),
        },
      };
    if (ci === "green" && pr > 0 && isSha(d.get("var:headSha")))
      return { event: "handedBack", assign: { passes: 0, judgeTries: 0, log: logWith(d.get("var:log"), `${d.get("var:repo")} version PR`, { pr }) } };
    return { event: "failed", assign: { holdReason: `No version PR came back for ${d.get("var:repo")}: open it per the repository's release mechanics.` } };
  },
);

export const Report = observe({ watch: ["var:reported"] }, (d) => (d.get("var:reported") ? "reported" : undefined));
