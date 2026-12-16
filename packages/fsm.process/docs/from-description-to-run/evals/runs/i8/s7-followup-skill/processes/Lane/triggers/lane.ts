import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Issue = { ref: string; title?: string; kind?: string; notes?: string };
type Item = Issue & { item: "issue" | "versionPr" };
type Handback = { repo?: string; pr?: number; headSha?: string; ticket?: string; ci?: string; filed?: string[]; none?: boolean; versionPr?: boolean };
type Finding = { severity: string; summary: string; fix?: boolean; reason?: string };
const sha = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");
type Result = { ref: string; title?: string; item: string; pr?: number; status: string; sha?: string; fixed?: Finding[]; filed?: string[]; steps?: string };

// Pick: the next issue, then the release, a new branch when an open PR blocks it, or done.
export const Pick = observe(
  { watch: ["var:issues", "var:position", "var:blocked", "var:results", "var:releaseTried", "var:repo"] },
  (d) => {
    const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
    const pos = (d.get("var:position") as number | undefined) ?? 0;
    const results = (d.get("var:results") as Result[] | undefined) ?? [];
    if (pos < issues.length) {
      if (d.get("var:blocked")) return "needBranch";
      return { event: "nextIssue", assign: { current: { ...issues[pos], item: "issue" } } };
    }
    if (!d.get("var:releaseTried") && results.some((r) => r.status === "merged")) {
      const repo = d.get("var:repo") as string;
      return { event: "release", assign: { current: { ref: `${repo} version packages`, title: "Version packages", item: "versionPr" } } };
    }
    return "finished";
  },
);

// AskBranch: asked until the human names a branch other than the blocked one, or declines.
export const AskBranch = observe({ watch: ["form:branch", "var:laneBranch", "var:branch"] }, (d) => {
  const r = d.get("form:branch") as Request | undefined;
  if (r?.status === "declined") return { event: "stopped", assign: { stopped: true, branchNote: "" } };
  if (r?.status !== "answered") return undefined;
  const given = String(r.answer?.value?.branch ?? "").trim();
  const blockedBranch = (d.get("var:laneBranch") as string | undefined) ?? (d.get("var:branch") as string);
  if (!given || given === blockedBranch)
    return { event: "sameBranch", assign: { branchNote: `"${given}" is the branch the open pull request blocks; name another one.` } };
  return { event: "branchGiven", assign: { laneBranch: given, blocked: false, branchNote: "" } };
});

// Kind: entering the gate resets its counters.
export const Kind = observe({ watch: ["var:current"] }, (d) => {
  const cur = d.get("var:current") as Item | undefined;
  if (!cur) return undefined;
  return cur.item === "versionPr"
    ? { event: "versionPr", assign: { itemKind: "versionPr", pass: 1, fixTries: 0, releaseTried: true } }
    : { event: "issue", assign: { itemKind: "issue", pass: 1, fixTries: 0 } };
});

// Fix: a pull request for this issue whose head has green CI; red goes back, three times at most.
export const Fix = observe({ watch: ["var:handback", "var:current", "var:fixTries"] }, (d) => {
  const hb = d.get("var:handback") as Handback | undefined;
  const cur = d.get("var:current") as Item;
  const named = !!hb && hb.ticket === cur.ref && !!hb.pr && !!hb.headSha;
  if (named && hb?.ci === "green") return "handedBack";
  const tries = ((d.get("var:fixTries") as number | undefined) ?? 0) + 1;
  if (tries >= 3) return "failed";
  const reason = named
    ? `CI on head ${hb?.headSha} of pull request #${hb?.pr} is ${hb?.ci ?? "unknown"}, not green`
    : "The handback does not name this issue's pull request and head SHA";
  return { event: "ciRed", facts: { reason }, assign: { fixTries: tries } };
});

export const OpenVersionPr = observe({ watch: ["var:handback"] }, (d) => {
  const hb = d.get("var:handback") as Handback | undefined;
  if (hb?.none === true) return "noVersionPr";
  return hb?.versionPr === true && hb.pr && hb.headSha && hb.ci === "green" ? "handedBack" : "failed";
});

export const Review = observe({ watch: ["file:/review.md", "var:reviewedSha", "var:handback"] }, (d) => {
  const text = (d.get("file:/review.md") as string | undefined) ?? "";
  const hb = d.get("var:handback") as Handback | undefined;
  return /^## Findings/m.test(text) && !!hb?.headSha && sha(d.get("var:reviewedSha")) === sha(hb.headSha) ? "reviewed" : "failed";
});

// Judge: the Decision line and the variable agree; a fix carries its gate line; three passes at most.
export const Judge = observe(
  { watch: ["file:/verdict.md", "var:decision", "var:findings", "var:pass"] },
  (d) => {
    const text = (d.get("file:/verdict.md") as string | undefined) ?? "";
    const decision = d.get("var:decision") as string | undefined;
    const line = /^Decision: *(\w+)/m.exec(text)?.[1];
    const findings = (d.get("var:findings") as Finding[] | undefined) ?? [];
    const pass = (d.get("var:pass") as number | undefined) ?? 1;
    if (!decision || line !== decision) return "failed";
    if (findings.some((f) => f.fix) && !text.includes("<!-- gate:")) return "failed";
    if (decision === "merge") return "merge";
    if (decision === "waitingOnHuman") return "waitingOnHuman";
    if (decision === "reverify") return pass >= 3 ? "stillCritical" : "reverify";
    return "failed";
  },
);

export const FixFindings = observe({ watch: ["var:handback", "var:reviewedSha", "var:pass"] }, (d) => {
  const hb = d.get("var:handback") as Handback | undefined;
  const pass = (d.get("var:pass") as number | undefined) ?? 1;
  return hb?.ci === "green" && hb.headSha && sha(hb.headSha) !== sha(d.get("var:reviewedSha"))
    ? { event: "fixed", assign: { pass: pass + 1 } }
    : "failed";
});

export const MergeKind = observe({ watch: ["var:current"] }, (d) =>
  (d.get("var:current") as Item).item === "versionPr"
    ? { event: "versionMerge", assign: { mergeRoute: "versionPr" } }
    : { event: "issueMerge", assign: { mergeRoute: "issue" } },
);

export const Merge = observe(
  { watch: ["var:merged", "var:handback", "var:current", "var:results", "var:position", "var:findings", "var:filed"] },
  (d) => {
    const m = d.get("var:merged") as { pr?: number; sha?: string; record?: boolean; closed?: boolean } | undefined;
    const hb = d.get("var:handback") as Handback;
    const cur = d.get("var:current") as Item;
    if (!(m && hb?.pr !== undefined && Number(m.pr) === Number(hb.pr) && m.sha && m.record === true && m.closed === true)) return "failed";
    const results = (d.get("var:results") as Result[] | undefined) ?? [];
    const findings = (d.get("var:findings") as Finding[] | undefined) ?? [];
    const filed = [...((d.get("var:filed") as string[] | undefined) ?? []), ...(hb.filed ?? [])];
    const pos = (d.get("var:position") as number | undefined) ?? 0;
    const entry: Result = { ref: cur.ref, title: cur.title, item: "issue", pr: hb.pr, status: "merged", sha: m.sha, fixed: findings.filter((f) => f.fix), filed };
    return { event: "merged", assign: { results: [...results, entry], position: pos + 1 } };
  },
);

export const Publish = observe({ watch: ["var:releaseResult", "var:handback", "var:current", "var:results"] }, (d) => {
  const rr = d.get("var:releaseResult") as { status?: string; versions?: string[]; steps?: string } | undefined;
  const hb = d.get("var:handback") as Handback;
  const cur = d.get("var:current") as Item;
  const results = (d.get("var:results") as Result[] | undefined) ?? [];
  const entry = (status: string): Result => ({ ref: cur.ref, title: cur.title, item: "versionPr", pr: hb?.pr, status, steps: rr?.steps });
  if (rr?.status === "published" && rr.versions?.length) return { event: "published", assign: { results: [...results, entry("released")] } };
  if (rr?.status === "firstPublish" && rr.steps) return { event: "firstPublish", assign: { results: [...results, entry("waiting")] } };
  if (rr?.status === "notTrusted" && rr.steps) return { event: "notTrusted", assign: { results: [...results, entry("waiting")] } };
  return "failed";
});

export const Park = observe(
  { watch: ["var:waitingSteps", "var:handback", "var:current", "var:results", "var:position"] },
  (d) => {
    const steps = d.get("var:waitingSteps") as string | undefined;
    if (!steps?.trim()) return "failed";
    const hb = d.get("var:handback") as Handback | undefined;
    const cur = d.get("var:current") as Item;
    const results = (d.get("var:results") as Result[] | undefined) ?? [];
    const pos = (d.get("var:position") as number | undefined) ?? 0;
    const entry: Result = { ref: cur.ref, title: cur.title, item: cur.item, pr: hb?.pr, status: "waiting", steps };
    return { event: "parked", assign: { results: [...results, entry], position: cur.item === "issue" ? pos + 1 : pos, blocked: true } };
  },
);

export const Stuck = observe(
  { watch: ["var:stuckNote", "var:current", "var:results", "var:position"] },
  (d) => {
    const note = d.get("var:stuckNote") as string | undefined;
    if (!note) return undefined;
    const cur = d.get("var:current") as Item;
    const results = (d.get("var:results") as Result[] | undefined) ?? [];
    const pos = (d.get("var:position") as number | undefined) ?? 0;
    const entry: Result = { ref: cur.ref, title: cur.title, item: cur.item, status: "waiting", steps: note };
    return { event: "stuck", assign: { results: [...results, entry], position: cur.item === "issue" ? pos + 1 : pos, blocked: true } };
  },
);

export const Finish = observe({ watch: ["var:handedBackAt"] }, (d) => (d.get("var:handedBackAt") ? "handedBack" : undefined));
