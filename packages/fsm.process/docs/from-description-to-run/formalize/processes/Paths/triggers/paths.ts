// Paths' triggers: the check reads the problems CheckCases gathered.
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
const norm = (s: unknown) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const brief = (problems: string[]) =>
  problems.length > 8 ? [...problems.slice(0, 8), `and ${problems.length - 8} more`] : problems;

// The bounded check: a counter for the checked state, reset when it succeeds; the third failure is checkFailed.
function bounded(problems: string[], tries: unknown, ok: string) {
  if (!problems.length) return { event: ok, assign: { tries: 0 } };
  const n = Number(tries ?? 0) + 1;
  const reason = `Check: ${brief(problems).join("; ")}.`;
  return n >= 3
    ? { event: CHECK_FAILED, facts: { reason } }
    : { event: REVISE, facts: { reason }, assign: { tries: n } };
}

export const Prepare = observe({ watch: ["var:given"] }, (d) =>
  Array.isArray(d.get("var:given")) ? "prepared" : undefined,
);
export const WriteCases = observe({ watch: ["var:written"] }, (d) =>
  Array.isArray(d.get("var:written")) ? "written" : undefined,
);
// A chartFault goes on to Publish at once, whatever the cases' problems, so the root sends the chart back (Build
// chartFault → Draw); the problems are listed once each.
export const CheckCases = observe(
  { watch: ["var:caseProblems", "var:tries", "var:chartFault", "var:salvage"] },
  (d) => {
    const fault = d.get("var:chartFault") as any;
    if (fault && typeof fault === "object" && norm(fault.reason))
      return { event: "listed", assign: { tries: 0 } };
    // v1.1: after a salvage the kept files go on as they stand (the problems published with them, for RESULT.md): no
    // writer is left to send them back to, and a second 20-minute round would repeat the stall.
    if (norm(d.get("var:salvage")) && Array.isArray(d.get("var:caseProblems")))
      return { event: "listed", assign: { tries: 0 } };
    const problems = [...new Set(list(d.get("var:caseProblems")).map((p) => norm(p)))].filter(
      Boolean,
    );
    return bounded(problems, d.get("var:tries"), "listed");
  },
);

export const Publish = observe({ watch: ["var:published"] }, (d) =>
  d.get("var:published") ? "published" : undefined,
);
export const Stopped = observe({ watch: ["var:stopped"] }, (d) =>
  d.get("var:stopped") !== undefined ? "checkFailed" : undefined,
);
// v1.1: the writer's timeout (or failure) is recorded and its kept files copied back (Salvage), then checked.
export const TimedOut = observe({ watch: ["var:salvage"] }, (d) =>
  norm(d.get("var:salvage")) ? "kept" : undefined,
);
export const Salvage = observe({ watch: ["var:salvaged"] }, (d) =>
  d.get("var:salvaged") !== undefined ? "salvaged" : undefined,
);
