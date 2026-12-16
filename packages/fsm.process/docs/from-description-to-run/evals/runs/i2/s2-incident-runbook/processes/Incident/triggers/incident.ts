// Triggers of the Incident process: one per leaf, named as the state.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

// Non-event strings live in constants (P2: every string literal a trigger returns is read as an event).
const BY_COMMANDER = "commander-role";
const BY_ENGINEER = "engineer-role";
const NO_REASON = "The engineer gave no reason.";
const NOT_BACK = "The service is not back.";
// process.json defaults are not applied to the instance's variables (found in run 1): fall back here.
const DEFAULT_ACK_WINDOW_MS = 900000;
const DEFAULT_ON_CALL = "on-call engineer";
const DEFAULT_BACKUP = "backup engineer";

const answered = (r: Request | undefined) => (r?.status === "answered" ? r.answer?.value : undefined);
const timedOut = (d: { get(k: string): unknown; reached(t: number): boolean }) => {
  const entered = d.get("state:enteredAt") as number | undefined;
  const window = (d.get("var:ackWindowMs") as number | undefined) ?? DEFAULT_ACK_WINDOW_MS;
  return entered !== undefined && d.reached(entered + window);
};

// Page/Primary: the on-call acknowledges within the window, or the window passes (a decline counts as no ack).
export const Primary = observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", "var:onCall", "form:ack"] }, (d) => {
  const r = d.get("form:ack") as Request | undefined;
  const v = answered(r);
  if (v?.decision === "approve") return { event: "acknowledged", assign: { engineer: d.get("var:onCall") ?? DEFAULT_ON_CALL } };
  if (v || r?.status === "declined") return "expired";
  return timedOut(d) ? "expired" : undefined;
});

// Page/Backup: the same for the backup engineer.
export const Backup = observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", "var:backup", "form:backupAck"] }, (d) => {
  const r = d.get("form:backupAck") as Request | undefined;
  const v = answered(r);
  if (v?.decision === "approve") return { event: "acknowledged", assign: { engineer: d.get("var:backup") ?? DEFAULT_BACKUP } };
  if (v || r?.status === "declined") return "noAck";
  return timedOut(d) ? "noAck" : undefined;
});

// Diagnose: the agent wrote this round's diagnosis (its stamp equals the round).
export const Diagnose = observe({ watch: ["var:diagnosisRound", "var:round", "var:severity", "file:/diagnosis.md"] }, (d) => {
  const round = (d.get("var:round") as number | undefined) ?? 0;
  return d.get("var:diagnosisRound") === round && d.get("var:severity") && d.get("file:/diagnosis.md") ? "diagnosed" : undefined;
});

// Decide: mitigate, false alarm, or rediagnose (with its reason, at most twice: the final form has no rediagnose).
export const Decide = observe({ watch: ["form:decide", "form:decideFinal", "var:round"] }, (d) => {
  const v = answered(d.get("form:decide") as Request | undefined) ?? answered(d.get("form:decideFinal") as Request | undefined);
  if (!v) return undefined;
  const round = (d.get("var:round") as number | undefined) ?? 0;
  if (v.decision === "rediagnose" && round < 2) {
    const reason = (v.reason as string | undefined) || NO_REASON;
    return { event: "rediagnose", facts: { reason }, assign: { decision: v, round: round + 1 } };
  }
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: v } };
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: v } };
  return undefined;
});

// Mitigate/Record: the engineer recorded what they did.
export const Record = observe({ watch: ["form:notes"] }, (d) => {
  const v = answered(d.get("form:notes") as Request | undefined);
  return v?.actions ? { event: "recorded", assign: { mitigation: v.actions } } : undefined;
});

// Mitigate/ConfirmRoute: SEV1 → commander, SEV2/SEV3 → the engineer.
export const ConfirmRoute = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (!s) return undefined;
  return s === "SEV1" ? { event: "commander", assign: { confirmBy: BY_COMMANDER } } : { event: "engineer", assign: { confirmBy: BY_ENGINEER } };
});

// Mitigate/Commander: the incident commander confirms, or says the service is not back.
export const Commander = observe({ watch: ["form:confirm"] }, (d) => {
  const v = answered(d.get("form:confirm") as Request | undefined);
  if (!v) return undefined;
  const confirmation = { by: BY_COMMANDER, decision: v.decision, comment: v.comment ?? null };
  return v.decision === "approve"
    ? { event: "confirmed", assign: { confirmation } }
    : { event: "notBack", facts: { reason: (v.comment as string | undefined) || NOT_BACK }, assign: { confirmation } };
});

// Mitigate/SelfConfirm: the engineer confirms, or says the service is not back.
export const SelfConfirm = observe({ watch: ["form:selfConfirm"] }, (d) => {
  const v = answered(d.get("form:selfConfirm") as Request | undefined);
  if (!v) return undefined;
  const confirmation = { by: BY_ENGINEER, decision: v.decision, comment: v.comment ?? null };
  return v.decision === "approve"
    ? { event: "confirmed", assign: { confirmation } }
    : { event: "notBack", facts: { reason: (v.comment as string | undefined) || NOT_BACK }, assign: { confirmation } };
});

// Close/PostmortemRoute: SEV1/SEV2 need a postmortem, SEV3 does not.
export const PostmortemRoute = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (!s) return undefined;
  return s === "SEV3" ? { event: "notNeeded", assign: { postmortemNeeded: false } } : { event: "needed", assign: { postmortemNeeded: true } };
});

// Close/Postmortem: the agent wrote postmortem.md.
export const Postmortem = observe({ watch: ["file:/postmortem.md"] }, (d) => (d.get("file:/postmortem.md") ? "drafted" : undefined));

// Close/Resolve: the resolution is recorded.
export const Resolve = observe({ watch: ["var:resolution"] }, (d) => (d.get("var:resolution") ? "resolved" : undefined));

// Escalate: the note for the engineering manager is written.
export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) => (d.get("file:/escalation.md") ? "escalated" : undefined));
