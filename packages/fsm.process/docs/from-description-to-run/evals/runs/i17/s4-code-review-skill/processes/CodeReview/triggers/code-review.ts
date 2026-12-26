// CodeReview's triggers: one per leaf, named as the state; only `observe` is imported from the engine.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
const SOURCES = ["issue", "argument", "file", "answer", "none"]; // constants: P2 reads returned strings as events
const PIN = ["ok", "badRef", "emptyDiff"];
const TODO = "The issue tracker was not provided: run /setup-matt-pocock-skills, then start the review again.";
const NO_SPEC = "no spec available";
const WATCHED = ["CODING_STANDARDS.md", "CONTRIBUTING.md"];

const norm = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");
const parse = (v: any) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const blank = (v: unknown) => !String(v ?? "").trim();

// One check helper for the three agent checks of the root: a bounded send-back (no person in the loop),
// one counter per checked state, reset when it succeeds; `checkFailed` on the third failure.
function bounded(problems: string[], tries: unknown, counter: string, ok: { event: string; assign?: Record<string, unknown> }) {
  if (!problems.length) return { ...ok, assign: { ...(ok.assign ?? {}), [counter]: 0 } };
  const n = Number(tries ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return n >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { [counter]: n } };
}

export const Tracker = observe({ watch: ["var:trackerDoc"] }, (d) =>
  blank(d.get("var:trackerDoc"))
    ? { event: "unconfigured", assign: { route: "unconfigured", todo: TODO } }
    : { event: "configured", assign: { route: "configured" } },
);

export const FixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) =>
  blank(d.get("var:fixedPoint")) ? { event: "missing", assign: { route: "ask" } } : { event: "given", assign: { route: "pin" } },
);

// Asked until given: spaces pass minLength, so the trigger re-asks with a note.
export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: "declined", note: "" } };
  if (r?.status !== "answered") return undefined;
  const v = String(r.answer?.value?.fixedPoint ?? "").trim();
  if (!v) return { event: "unusable", assign: { note: "Give a commit, branch, tag or expression such as HEAD~5." } };
  return { event: "answered", assign: { fixedPoint: v, note: "" } };
});

export const Pin = observe(
  { watch: ["var:pinStatus", "var:base", "var:commits", "var:diffCommand", "var:branch", "var:fixedPoint", "var:pinTries"] },
  (d) => {
    const status = norm(d.get("var:pinStatus"));
    const problems: string[] = [];
    if (!PIN.includes(status)) problems.push(`pinStatus must be ok, badRef or emptyDiff, not "${status}"`);
    else if (status === "badRef") return { event: "badRef", assign: { status: "badRef", pinTries: 0 } };
    else if (status === "emptyDiff") return { event: "emptyDiff", assign: { status: "emptyDiff", pinTries: 0 } };
    else {
      const fp = String(d.get("var:fixedPoint") ?? "").trim();
      const commits = parse(d.get("var:commits"));
      const cmd = String(d.get("var:diffCommand") ?? "");
      if (!/^[0-9a-f]{40}$/.test(norm(d.get("var:base")))) problems.push("base must be a bare 40-character hex SHA");
      if (!Array.isArray(commits) || !commits.length || commits.some((c) => blank(c))) problems.push("commits must list at least one log line");
      if (!/\bgit\b.*\bdiff\b/.test(cmd) || !cmd.includes(`${fp}...HEAD`)) problems.push(`diffCommand must be the three-dot git diff ${fp}...HEAD`);
      if (blank(d.get("var:branch"))) problems.push("branch must name the current branch, or HEAD");
      if (!problems.length) return { event: "pinned", assign: { commitList: commits, pinTries: 0 } };
    }
    return bounded(problems, d.get("var:pinTries"), "pinTries", { event: "pinned" });
  },
);

export const Unpinned = observe({ watch: ["state:visit"] }, () => "unpinned");

// The spec search: an alternative found needs its text and where it came from; none goes to the user,
// with the path they gave named in the reason when it was not found.
export const FindSpec = observe(
  { watch: ["var:specSource", "var:specFrom", "file:/spec.md", "var:userSpecPath", "var:specTries"] },
  (d) => {
    const source = norm(d.get("var:specSource")).toLowerCase();
    const from = String(d.get("var:specFrom") ?? "").trim();
    const asked = String(d.get("var:userSpecPath") ?? "").trim();
    const problems: string[] = [];
    if (!SOURCES.includes(source)) problems.push(`specSource must be one of ${SOURCES.join(", ")}, not "${source}"`);
    else if (source === "none") {
      const reason = asked ? `${asked} was not found in the repository` : "No spec was found";
      return { event: "notFound", facts: { reason }, assign: { specTries: 0, specStatus: NO_SPEC } };
    } else {
      if (blank(d.get("file:/spec.md"))) problems.push("spec.md must hold the spec's text");
      if (!from) problems.push("specFrom must name the issue number or the path");
      else if (source === "issue" && !/^#?\d+$/.test(norm(from))) problems.push(`specFrom must be the issue number, not "${from}"`);
      if (source === "answer" && !asked) problems.push("specSource answer needs a path the user gave");
    }
    return bounded(problems, d.get("var:specTries"), "specTries", { event: "found", assign: { specStatus: "found" } });
  },
);

export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: "declined", specStatus: NO_SPEC, note: "" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const path = String(v.path ?? "").trim();
  if (v.none === true && !path) return { event: "noSpec", assign: { specStatus: NO_SPEC, note: "" } };
  if (path && v.none !== true) return { event: "pathGiven", assign: { userSpecPath: path, note: "" } };
  return { event: "unusable", assign: { note: "Give the spec's path, or tick none, not both and not neither." } };
});

// The evidence check: each of the two files the source names that exists must be on the list.
export const FindStandards = observe({ watch: ["var:standardsFiles", "var:checked", "var:standardsTries"] }, (d) => {
  const files = parse(d.get("var:standardsFiles"));
  const checked = parse(d.get("var:checked"));
  const problems: string[] = [];
  if (!Array.isArray(files) || files.some((f) => typeof f !== "string" || blank(f))) problems.push("standardsFiles must be an array of paths");
  if (!Array.isArray(checked)) problems.push("checked must be an array of { path, exists }");
  else
    for (const name of WATCHED) {
      const c = checked.find((x: any) => String(x?.path ?? "").trim() === name);
      if (!c || typeof c.exists !== "boolean") problems.push(`checked must say whether ${name} exists`);
      else if (c.exists && Array.isArray(files) && !files.some((f: string) => f.trim().replace(/^\.\//, "") === name))
        problems.push(`${name} exists and must be on standardsFiles`);
    }
  return bounded(problems, d.get("var:standardsTries"), "standardsTries", { event: "listed", assign: { standardsList: files } });
});

// The join: every key spawned this visit done and not failed (a failed child sends childFailed first).
export const Reviews = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = d.get("var:pending") as string[] | undefined;
  const ended = (j?: Job) => j?.status === "done" && j.outcome?.status !== "failed";
  return keys?.length && keys.every((k) => ended(d.get(`job:${k}`) as Job | undefined)) ? "joined" : undefined;
});

export const Aggregate = observe({ watch: ["file:/review.md"] }, (d) => (d.get("file:/review.md") ? "reported" : undefined));
