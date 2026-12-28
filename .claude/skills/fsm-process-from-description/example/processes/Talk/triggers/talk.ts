// Talk's triggers: one per leaf, named as the state; only `observe` is imported from the engine.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const LEVELS = ["beginner", "advanced"]; // other strings stay in constants: P2 reads every returned string as an event

// A form re-asked until usable: an unusable answer loops back with a note for the next form;
// `proposal` is optional in the chart, since a re-ask leaves it unchanged (rule 1).
export const Propose = observe({ watch: ["form:abstract"] }, (d) => {
  const r = d.get("form:abstract") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: "withdrawn" } }; // every form can be declined: the source's non-success end, status naming the cause
  if (r?.status !== "answered") return undefined; // undefined: wait for a watched key to change
  const v = r.answer?.value;
  if (!String(v?.title ?? "").trim())
    return { event: "unusable", assign: { note: "Give the talk a title." } }; // minLength passes spaces
  return { event: "submitted", assign: { proposal: v, note: "" } }; // clear the per-visit note when the loop moves on
});

// A choice with text: the enum picks the event; a send-back carries its question as the reason for the next visit.
export const Chair = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: "declined" } }; // an approver's decline rejects
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack")
    // `question` is optional in the schema: the trigger checks it, spaces re-asked through the reason
    return {
      event: "sendBack",
      facts: { reason: v.question?.trim() || "Say what to change." },
      assign: { question: v.question ?? "", chairDecision: v.decision },
    };
  return {
    event: v.decision === "accept" ? "accept" : "decline",
    assign: { chairDecision: v.decision, question: "" },
  };
});

// A decision from data: one event per branch, exhaustive; its output `route` is optional (same data, same route).
export const Length = observe({ watch: ["var:proposal"] }, (d) => {
  const minutes = Number((d.get("var:proposal") as { minutes?: unknown } | undefined)?.minutes);
  return minutes > 30
    ? { event: "long", assign: { route: "committee" } }
    : { event: "short", assign: { route: "chair" } };
});

// An approval: `reject` is an answer (reason in `comment`), a decline the form's status (reason in `answer.reason`).
export const Committee = observe({ watch: ["form:committee"] }, (d) => {
  const r = d.get("form:committee") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: "declined" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  return {
    event: v.decision === "approve" ? "accept" : "decline",
    assign: { committeeDecision: v.decision },
  };
});

// A pass-through: several inner paths leave the composite through one event.

// Checking an agent's output: every fact of the outcome a later step reads, a bounded send-back (no person in the loop),
// `checkFailed` (the check's own event, never `failed`) on the third failure.
export const Blurb = observe({ watch: ["file:/blurb.md", "var:level", "var:tries"] }, (d) => {
  const text = String(d.get("file:/blurb.md") ?? "");
  const level = String(d.get("var:level") ?? "")
    .replace(/["'\s]/g, "")
    .toLowerCase(); // normalise what the agent typed
  const problems: string[] = []; // a helper's problems are an array, never strings P2 would read as events
  if (/^#/m.test(text)) problems.push("blurb.md has a heading");
  if (!LEVELS.includes(level)) problems.push(`level must be beginner or advanced, not "${level}"`);
  else if (!text.includes(`Level: ${level}`))
    problems.push(`blurb.md has no line "Level: ${level}"`);
  if (!problems.length) return { event: "written", assign: { tries: 0 } }; // one counter per checked state, reset when it succeeds
  const tries = Number(d.get("var:tries") ?? 0) + 1; // the agent state's own counter stays undeclared (A2)
  const reason = `Check: ${problems.join("; ")}.`; // a fixed prefix tells a check's reason from a person's
  return tries >= 3
    ? { event: "checkFailed", facts: { reason } }
    : { event: "revise", facts: { reason }, assign: { tries } };
});

// A wait with a deadline from a parameter (the source's value is its default in process.json), ended early by an answer.
export const Confirm = observe(
  { watch: ["clock", "state:enteredAt", "var:replyWindowMs", "form:confirm"] },
  (d) => {
    const r = d.get("form:confirm") as Request | undefined;
    if (r?.status === "declined" || r?.answer?.value?.decision === "reject")
      return { event: "decline", assign: { status: "withdrawn" } }; // a step after the approval: the same end
    if (r?.status === "answered") return "confirmed";
    return d.reached((d.get("state:enteredAt") as number) + Number(d.get("var:replyWindowMs")))
      ? "expired"
      : undefined;
  },
);

export const Schedule = observe({ watch: ["form:slot"] }, (d) => {
  const r = d.get("form:slot") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: "cancelled" } };
  return r?.status === "answered"
    ? { event: "scheduled", assign: { slot: r.answer?.value?.slot } }
    : undefined;
});
