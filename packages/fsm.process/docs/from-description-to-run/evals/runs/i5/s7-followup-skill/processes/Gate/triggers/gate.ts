import { observe } from "@statewalker/fsm-process.core/triggers";

const MERGE = "merge";
const FIX_MERGE = "fixThenMerge";
const FIX_REVERIFY = "fixThenReverify";
const REVERIFY = "reverify";
const LIMIT_REASON = "A critical finding is still open after three passes.";
const HOLD_REASON = "The session decided: Waiting on human.";
const MAX_PASSES = 3;

// Each looping agent echoes the pass it worked on: only this pass's work counts.
export const Review = observe({ watch: ["var:reviewedPass", "var:pass", "var:reviewedSha"] }, (d) => {
  const pass = (d.get("var:pass") as number | undefined) ?? 1;
  return d.get("var:reviewedPass") === pass ? { event: "reviewed", assign: { lastReviewedSha: d.get("var:reviewedSha") } } : undefined;
});

export const Judge = observe({ watch: ["var:judgedPass", "var:pass", "var:decision"] }, (d) => {
  const pass = (d.get("var:pass") as number | undefined) ?? 1;
  return d.get("var:judgedPass") === pass && d.get("var:decision") ? "judged" : undefined;
});

export const Route = observe({ watch: ["var:decision", "var:pass"] }, (d) => {
  const decision = d.get("var:decision") as string | undefined;
  const pass = (d.get("var:pass") as number | undefined) ?? 1;
  if (!decision) return undefined;
  if (decision === MERGE) return { event: "clear", assign: { route: decision, cleared: true } };
  if (decision === FIX_MERGE) return { event: "fix", assign: { route: decision } };
  if (decision === FIX_REVERIFY || decision === REVERIFY) {
    if (pass >= MAX_PASSES) return { event: "limit", assign: { route: decision, holdWhy: LIMIT_REASON } };
    if (decision === FIX_REVERIFY) return { event: "fix", assign: { route: decision } };
    return {
      event: "again",
      assign: { route: decision, pass: pass + 1 },
      facts: { reason: "The fix is not yet shown through the shipped dependencies: reproduce it through the production path." },
    };
  }
  return { event: "hold", assign: { route: decision, holdWhy: HOLD_REASON } };
});

export const Fix = observe({ watch: ["var:fixedPass", "var:pass", "var:fixedSha", "var:fixes", "var:fixedAll"] }, (d) => {
  const pass = (d.get("var:pass") as number | undefined) ?? 1;
  if (d.get("var:fixedPass") !== pass) return undefined;
  const all = (d.get("var:fixedAll") as unknown[] | undefined) ?? [];
  const fixes = (d.get("var:fixes") as unknown[] | undefined) ?? [];
  return { event: "fixed", assign: { headSha: d.get("var:fixedSha"), fixedAll: [...all, ...fixes] } };
});

export const AfterFix = observe({ watch: ["var:decision", "var:pass"] }, (d) => {
  const decision = d.get("var:decision") as string | undefined;
  const pass = (d.get("var:pass") as number | undefined) ?? 1;
  if (decision === FIX_MERGE) return { event: "clear", assign: { route: decision, cleared: true } };
  return decision
    ? { event: "again", assign: { route: decision, pass: pass + 1 }, facts: { reason: "A critical finding was fixed: re-verify only the fix diff since the last reviewed commit." } }
    : undefined;
});

export const Record = observe({ watch: ["var:recorded", "var:cleared"] }, (d) => {
  if (!d.get("var:recorded")) return undefined;
  return d.get("var:cleared") ? "pass" : "hold";
});
