// Paths' triggers: the check reads the problems CheckPaths gathered.
import { observe } from "@statewalker/fsm.process/triggers";

const REVISE = "revise";
const CHECK_FAILED = "checkFailed";
const text = (v: unknown): string => (typeof v === "string" ? v : "");
const json = (v: unknown): any => {
  const t = text(v).trim();
  if (!t) return undefined;
  try {
    return JSON.parse(t);
  } catch {
    return undefined;
  }
};
const norm = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const brief = (problems: string[]) => (problems.length > 8 ? [...problems.slice(0, 8), `and ${problems.length - 8} more`] : problems);

// The bounded check: a counter for the checked state, reset when it succeeds; the third failure is checkFailed.
function bounded(problems: string[], tries: unknown, ok: string) {
  if (!problems.length) return { event: ok, assign: { tries: 0 } };
  const n = Number(tries ?? 0) + 1;
  const reason = `Check: ${brief(problems).join("; ")}.`;
  return n >= 3 ? { event: CHECK_FAILED, facts: { reason } } : { event: REVISE, facts: { reason }, assign: { tries: n } };
}

export const Prepare = observe({ watch: ["var:given"] }, (d) => (Array.isArray(d.get("var:given")) ? "prepared" : undefined));
export const WritePaths = observe({ watch: ["file:/model/paths.json", "var:written"] }, (d) => (d.get("file:/model/paths.json") !== undefined ? "written" : undefined));
export const CheckPaths = observe({ watch: ["var:pathProblems", "var:tries"] }, (d) => {
  const problems = list(d.get("var:pathProblems")).map(String);
  return bounded(problems, d.get("var:tries"), "listed");
});

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
export const Stopped = observe({ watch: ["var:stopped"] }, (d) => (d.get("var:stopped") !== undefined ? "checkFailed" : undefined));
// timedOut is no failure: to fail the parent, a leaf returns failed at once.
export const TimedOut = observe({ watch: ["state:visit"] }, () => "failed");
