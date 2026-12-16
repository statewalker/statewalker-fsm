// Lane's triggers. Every agent output is checked for the fact the next step reads: the handback
// names this issue with green CI, the review names the reviewed head, the verdict judges every
// finding, a landing merged, recorded and closed. Loops with no person are bounded at three.
import { observe } from "@statewalker/fsm.process/triggers";

type Issue = { ref: string };
type Handback = { pr?: string; headSha?: string; ci?: string; ticket?: string };
type Request = { status: string; answer?: { value?: { branch?: string }; reason?: string } };
type Waiting = { ref: string; steps: string };
type Row = { issue: string; pr: string; status: string };

const parse = (v: unknown) =>
  typeof v === "string" && /^[[{]/.test(v.trim()) ? JSON.parse(v) : v;
const norm = (r: unknown) => String(r ?? "").replace(/["'\s]/g, "").toLowerCase();
const list = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const HEX = /^[0-9a-f]{40}$/;
const GREEN = "green";
const RELEASE = "release";
const ISSUE = "issue";

function handbackProblems(hb: Handback | undefined, ticket: string): string[] {
  if (!hb) return ["handback is missing"];
  const out: string[] = [];
  if (!norm(hb.ticket).includes(norm(ticket))) out.push(`handback names ${hb.ticket ?? "no ticket"}, not ${ticket}`);
  if (!HEX.test(norm(hb.headSha))) out.push("headSha is not a 40-character hex SHA");
  if (norm(hb.ci) !== GREEN) out.push(`CI on ${hb.headSha ?? "the head"} is ${hb.ci ?? "unknown"}, not green`);
  if (!hb.pr) out.push("handback names no pull request");
  return out;
}

export const Prepare = observe({ watch: ["file:/prep.md"] }, (d) => {
  const prep = String(d.get("file:/prep.md") ?? "");
  if (!/^## Deferred bugs/m.test(prep) || !/^## Release/m.test(prep)) return "failed";
  return {
    event: "prepared",
    assign: { position: 0, merged: 0, rows: [], waiting: [], fixedFindings: [], filedAll: [], pendingFixes: [] },
  };
});

export const Pick = observe({ watch: ["var:issues", "var:position"] }, (d) => {
  const issues = list<Issue>(d.get("var:issues"));
  const position = Number(d.get("var:position") ?? 0);
  return position < issues.length
    ? { event: "next", assign: { issue: issues[position] } }
    : "allTried";
});

export const Fix = observe(
  { watch: ["var:handback", "var:issue", "var:fixTries", "var:filed", "var:filedAll"] },
  (d) => {
    const issue = d.get("var:issue") as Issue;
    const hb = parse(d.get("var:handback")) as Handback | undefined;
    const p = handbackProblems(hb, issue.ref);
    const tries = Number(d.get("var:fixTries") ?? 0) + 1;
    const filedAll = [...new Set([...list<string>(d.get("var:filedAll")), ...list<string>(parse(d.get("var:filed")))])];
    if (!p.length)
      return {
        event: "handedBack",
        assign: { hb, kind: ISSUE, pass: 1, fixTries: 0, reviewTries: 0, judgeTries: 0, reviewedSha: "", filedAll },
      };
    if (tries >= 3)
      return {
        event: "checkFailed",
        assign: { hb, kind: ISSUE, fixTries: 0, filedAll, holdReason: `No green handback for ${issue.ref} after three tries: ${p.join("; ")}` },
      };
    return { event: "ciRed", facts: { reason: p.join("; ") }, assign: { fixTries: tries } };
  },
);

function reviewProblems(text: string, sha: string): string[] {
  const out: string[] = [];
  const first = text.trim().split("\n")[0] ?? "";
  if (!norm(first).startsWith("reviewed:") || !norm(first).includes(norm(sha)))
    out.push(`review.md does not start with Reviewed: ${sha}`);
  const findings = text.split("\n").filter((l) => /^- F\d+ \[class [a-e]\] /.test(l));
  if (!findings.length && !/^No findings/im.test(text))
    out.push("review.md has no line - F<n> [class <a-e>] <text> and does not say No findings");
  return out;
}

export const Review = observe(
  { watch: ["file:/review.md", "var:handback", "var:reviewTries"] },
  (d) => {
    const hb = parse(d.get("var:handback")) as Handback;
    const p = reviewProblems(String(d.get("file:/review.md") ?? ""), String(hb?.headSha ?? ""));
    const tries = Number(d.get("var:reviewTries") ?? 0) + 1;
    if (!p.length) return { event: "reviewed", assign: { reviewTries: 0, reviewedSha: norm(hb.headSha) } };
    if (tries >= 3) return { event: "checkFailed", assign: { reviewTries: 0 } };
    return { event: "malformed", facts: { reason: p.join("; ") }, assign: { reviewTries: tries } };
  },
);

const DECISIONS = ["merge", "reverify", "waitingonhuman"];

function verdictProblems(verdict: string, review: string, sha: string, decision: string): string[] {
  const out: string[] = [];
  const first = verdict.trim().split("\n")[0] ?? "";
  if (!norm(first).startsWith("verdictfor") || !norm(first).includes(norm(sha)))
    out.push(`verdict.md does not start with Verdict for ${sha}`);
  const ids = review.split("\n").map((l) => /^- (F\d+) \[class/.exec(l)?.[1]).filter((x): x is string => !!x);
  for (const id of ids)
    if (!new RegExp(`^${id}: (critical|high|medium|low)\\b`, "mi").test(verdict)) out.push(`verdict.md has no line ${id}: <severity> — <reason>`);
  if (!DECISIONS.includes(norm(decision))) out.push("decision is not merge, reverify or waitingOnHuman");
  return out;
}

const recordRows = (verdict: string) => {
  const part = verdict.split(/^## Record\s*$/m)[1] ?? "";
  return part.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("|") && !/^\|\s*-/.test(l) && !/^\|\s*finding\b/i.test(l));
};

export const Judge = observe(
  {
    watch: ["file:/verdict.md", "file:/review.md", "var:decision", "var:handback", "var:pass", "var:judgeTries", "var:filed", "var:filedAll", "var:pendingFixes"],
  },
  (d) => {
    const hb = parse(d.get("var:handback")) as Handback;
    const verdict = String(d.get("file:/verdict.md") ?? "");
    const decision = norm(d.get("var:decision"));
    const p = verdictProblems(verdict, String(d.get("file:/review.md") ?? ""), String(hb?.headSha ?? ""), decision);
    const tries = Number(d.get("var:judgeTries") ?? 0) + 1;
    const filedAll = [...new Set([...list<string>(d.get("var:filedAll")), ...list<string>(parse(d.get("var:filed")))])];
    if (p.length && tries >= 3) return { event: "checkFailed", assign: { judgeTries: 0 } };
    if (p.length) return { event: "unjudged", facts: { reason: p.join("; ") }, assign: { judgeTries: tries } };
    const pass = Number(d.get("var:pass") ?? 1);
    // The record rows of every pass of this pull request: a critical finding fixed through Refix
    // is a gate finding fixed before merging too.
    const earlier = pass > 1 ? list<string>(d.get("var:pendingFixes")) : [];
    const base = { judgeTries: 0, filedAll, pendingFixes: [...earlier, ...recordRows(verdict).map((r) => `pass ${pass}: ${r}`)] };
    if (decision === "merge") return { event: "merge", assign: base };
    if (decision === "reverify" && pass < 3) return { event: "reverify", assign: base };
    const holdReason =
      decision === "reverify"
        ? `A critical finding is still open after ${pass} passes (verdict.md)`
        : "The gate decided Waiting on human (verdict.md)";
    return { event: "hold", assign: { ...base, holdReason } };
  },
);

export const Refix = observe({ watch: ["var:handback", "var:reviewedSha", "var:pass"] }, (d) => {
  const hb = parse(d.get("var:handback")) as Handback | undefined;
  const fresh = HEX.test(norm(hb?.headSha)) && norm(hb?.headSha) !== norm(d.get("var:reviewedSha"));
  if (fresh && norm(hb?.ci) === GREEN)
    return { event: "refixed", assign: { hb, pass: Number(d.get("var:pass") ?? 1) + 1 } };
  return {
    event: "hold",
    assign: { holdReason: `The critical fix reached no new green head (head ${hb?.headSha ?? "?"}, CI ${hb?.ci ?? "?"})` },
  };
});

export const AfterMerge = observe({ watch: ["var:kind"] }, (d) =>
  d.get("var:kind") === RELEASE ? "publishRelease" : "landIssue",
);

export const Land = observe(
  {
    watch: ["var:landed", "var:issue", "var:position", "var:merged", "var:rows", "var:fixedFindings", "var:pendingFixes", "var:handback"],
  },
  (d) => {
    const issue = d.get("var:issue") as Issue;
    const hb = parse(d.get("var:handback")) as Handback;
    const l = parse(d.get("var:landed")) as Record<string, unknown> | undefined;
    const ok = l && norm(l.ticket).includes(norm(issue.ref)) && l.merged === true && l.recordPosted === true && l.closed === true;
    if (ok)
      return {
        event: "merged",
        assign: {
          position: Number(d.get("var:position") ?? 0) + 1,
          merged: Number(d.get("var:merged") ?? 0) + 1,
          rows: [...list<Row>(d.get("var:rows")), { issue: issue.ref, pr: String(hb?.pr ?? ""), status: "merged" }],
          fixedFindings: [...list<string>(d.get("var:fixedFindings")), ...list<string>(d.get("var:pendingFixes")).map((r) => `${hb?.pr}: ${r}`)],
          pendingFixes: [],
        },
      };
    return {
      event: "notMerged",
      assign: {
        holdReason: `${hb?.pr ?? "The pull request"} did not land: merged=${l?.merged}, recordPosted=${l?.recordPosted}, closed=${l?.closed}`,
      },
    };
  },
);

export const Park = observe(
  { watch: ["var:parked", "var:kind", "var:issue", "var:handback", "var:waiting", "var:rows", "var:position"] },
  (d) => {
    const kind = d.get("var:kind");
    const hb = parse(d.get("var:handback")) as Handback | undefined;
    const ref = kind === RELEASE ? String(hb?.pr ?? "") : (d.get("var:issue") as Issue).ref;
    const parked = parse(d.get("var:parked")) as { ref?: string; comment?: string } | undefined;
    const comment = String(parked?.comment ?? "").trim();
    if (norm(parked?.ref) !== norm(ref) || !/^waiting on human:/i.test(comment)) return "failed";
    return {
      event: "parked",
      assign: {
        waiting: [...list<Waiting>(d.get("var:waiting")), { ref, steps: comment.replace(/^waiting on human:\s*/i, "") }],
        rows: [...list<Row>(d.get("var:rows")), { issue: kind === RELEASE ? "version packages" : ref, pr: String(hb?.pr ?? ""), status: "waiting on human" }],
        position: Number(d.get("var:position") ?? 0) + (kind === RELEASE ? 0 : 1),
      },
    };
  },
);

export const AfterPark = observe({ watch: ["var:kind", "var:position", "var:issues"] }, (d) => {
  if (d.get("var:kind") === RELEASE) return "releaseParked";
  return Number(d.get("var:position") ?? 0) < list(d.get("var:issues")).length ? "moreIssues" : "laneOver";
});

export const NewBranch = observe(
  { watch: ["form:branch", "var:branch", "var:issues", "var:position", "var:waiting", "var:rows"] },
  (d) => {
    const r = d.get("form:branch") as Request | undefined;
    const issues = list<Issue>(d.get("var:issues"));
    const position = Number(d.get("var:position") ?? 0);
    const current = String(d.get("var:branch") ?? "");
    if (r?.status === "declined") {
      const rest = issues.slice(position);
      return {
        event: "stopped",
        assign: {
          waiting: [
            ...list<Waiting>(d.get("var:waiting")),
            ...rest.map((i) => ({ ref: i.ref, steps: `not started: the lane needs a branch other than ${current}, which an open pull request blocks` })),
          ],
          rows: [...list<Row>(d.get("var:rows")), ...rest.map((i) => ({ issue: i.ref, pr: "", status: "not started" }))],
          position: issues.length,
          note: "",
        },
      };
    }
    if (r?.status !== "answered") return undefined;
    const name = String(r.answer?.value?.branch ?? "").trim();
    if (!name || name === current)
      return { event: "sameBranch", assign: { note: `${name || "An empty name"} is the blocked branch: give another name.` } };
    return { event: "branched", assign: { branch: name, note: "" } };
  },
);

export const NeedRelease = observe({ watch: ["var:merged"] }, (d) =>
  Number(d.get("var:merged") ?? 0) > 0 ? "release" : "noRelease",
);

export const AwaitLower = observe({ watch: ["shared:/released/*", "var:waitFor"] }, (d) => {
  const names = d.list("shared:/released").map((e) => e.name);
  const need = list<string>(d.get("var:waitFor"));
  return need.every((s) => names.includes(`${s}.json`)) ? "lowerReleased" : undefined;
});

export const VersionPR = observe({ watch: ["var:handback", "var:packages", "var:verTries"] }, (d) => {
  const hb = parse(d.get("var:handback")) as Handback | undefined;
  const p = handbackProblems(hb, "version packages");
  if (!Array.isArray(parse(d.get("var:packages")))) p.push("packages is not a list");
  const tries = Number(d.get("var:verTries") ?? 0) + 1;
  if (!p.length)
    return { event: "versioned", assign: { hb, kind: RELEASE, pass: 1, verTries: 0, reviewTries: 0, judgeTries: 0, reviewedSha: "" } };
  if (tries >= 3)
    return { event: "checkFailed", assign: { kind: RELEASE, verTries: 0, holdReason: `No green version pull request after three tries: ${p.join("; ")}` } };
  return { event: "ciRed", facts: { reason: p.join("; ") }, assign: { verTries: tries } };
});

export const Publish = observe({ watch: ["var:release", "var:waiting", "var:handback", "var:repo"] }, (d) => {
  const rel = parse(d.get("var:release")) as { status?: string; versions?: unknown; comment?: string } | undefined;
  const status = norm(rel?.status);
  const versions = parse(rel?.versions);
  const hasVersions = versions && typeof versions === "object" && Object.keys(versions as object).length > 0;
  if (status === "published" && hasVersions) return { event: "released", assign: { releaseResult: rel } };
  const comment = String(rel?.comment ?? "").trim();
  if ((status === "firstpublish" || status === "notrustedpublisher") && /^waiting on human:/i.test(comment)) {
    const hb = parse(d.get("var:handback")) as Handback | undefined;
    return {
      event: "releaseHeld",
      assign: {
        releaseResult: rel,
        waiting: [...list<Waiting>(d.get("var:waiting")), { ref: `${d.get("var:repo")} ${hb?.pr ?? ""}`.trim(), steps: comment.replace(/^waiting on human:\s*/i, "") }],
      },
    };
  }
  return "failed";
});

export const Report = observe({ watch: ["var:result"] }, (d) => (d.get("var:result") ? "reported" : undefined));
export const LaneFailed = observe({ watch: ["var:result"] }, (d) => (d.get("var:result") ? "reported" : undefined));
