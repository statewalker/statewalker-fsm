// Triggers of the Section process. Draft and Check are agent states: each trigger first compares
// the stamp the agent returns with the attempt it keeps, then checks the outcome's facts; an unusable
// result is asked again at most three times in a row (then `failed`).
import { observe } from "@statewalker/fsm.process/triggers";

const NONE = "";
const ACCEPT = "accept";
const FIX = "fix";
const MAX_TRIES = 3;
const MAX_FIX_ROUNDS = 2;
const HEADING_LINE = /^\s{0,3}#/m;

function draftProblem(text: unknown): string | undefined {
  if (!String(text ?? NONE).trim()) return "section.md is missing or empty";
  if (HEADING_LINE.test(String(text))) return "section.md has a heading line; write the body only, the report adds the heading";
  return undefined;
}
function checkProblem(verdict: unknown, fixes: unknown): string | undefined {
  if (verdict !== ACCEPT && verdict !== FIX) return `verdict is ${JSON.stringify(verdict)}; it must be accept or fix`;
  if (verdict === FIX && !String(fixes ?? NONE).trim()) return "verdict is fix but fixes lists nothing to fix";
  return undefined;
}

export const Draft = observe(
  { watch: ["file:/section.md", "var:draftedAttempt", "var:draftAttempt", "var:draftTries", "var:checkAttempt"] },
  (d) => {
    const attempt = d.get("var:draftAttempt") as number;
    const problem =
      d.get("var:draftedAttempt") !== attempt ? `draftedAttempt must be ${attempt}` : draftProblem(d.get("file:/section.md"));
    if (!problem) {
      const check = ((d.get("var:checkAttempt") as number | undefined) ?? 0) + 1;
      return { event: "drafted", assign: { checkAttempt: check, checkTries: 0, draftTries: 0 } };
    }
    const tries = ((d.get("var:draftTries") as number | undefined) ?? 0) + 1;
    if (tries >= MAX_TRIES) return { event: "failed", facts: { reason: problem } };
    return { event: "retry", facts: { reason: problem }, assign: { draftTries: tries, draftAttempt: attempt + 1 } };
  },
);

export const Check = observe(
  {
    watch: ["var:verdict", "var:fixes", "var:checkedAttempt", "var:checkAttempt", "var:checkTries", "var:fixRound", "var:draftAttempt"],
  },
  (d) => {
    const attempt = d.get("var:checkAttempt") as number;
    const verdict = d.get("var:verdict");
    const fixes = String(d.get("var:fixes") ?? NONE).trim();
    const problem = d.get("var:checkedAttempt") !== attempt ? `checkedAttempt must be ${attempt}` : checkProblem(verdict, fixes);
    if (problem) {
      const tries = ((d.get("var:checkTries") as number | undefined) ?? 0) + 1;
      if (tries >= MAX_TRIES) return { event: "failed", facts: { reason: problem } };
      return { event: "retry", facts: { reason: problem }, assign: { checkTries: tries, checkAttempt: attempt + 1 } };
    }
    if (verdict === ACCEPT) return { event: "accepted", assign: { notes: NONE } };
    const round = (d.get("var:fixRound") as number | undefined) ?? 0;
    if (round >= MAX_FIX_ROUNDS) return { event: "kept", assign: { notes: fixes } };
    const draft = (d.get("var:draftAttempt") as number) + 1;
    return { event: "fix", facts: { reason: fixes }, assign: { fixRound: round + 1, draftAttempt: draft, draftTries: 0 } };
  },
);

export const Publish = observe({ watch: ["state:visit", "var:published"] }, (d) =>
  d.get("var:published") === undefined ? undefined : "published",
);
