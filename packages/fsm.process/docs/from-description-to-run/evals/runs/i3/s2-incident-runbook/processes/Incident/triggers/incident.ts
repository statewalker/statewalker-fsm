// Incident triggers: one per leaf. Every string a trigger returns is an event name (P2), so other
// strings live in constants.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

/** The source's acknowledgement window: 15 minutes (parameter defaults are not applied). */
const ACK_WINDOW_MS = 15 * 60_000;
const ROLE_ONCALL = "on-call";
const ROLE_BACKUP = "backup";
const SEV1 = "SEV1";
const SEV3 = "SEV3";
const COMMANDER = "commander";
const ENGINEER = "engineer";
const MAX_REDIAGNOSES = 2;

function page(form: string, role: string) {
  return observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", `form:${form}`] }, (d) => {
    const r = d.get(`form:${form}`) as Request | undefined;
    if (r?.status === "answered") return { event: "acknowledged", assign: { responder: { role, name: r.answer?.value?.name } } };
    if (r?.status === "declined") return "declined";
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? ACK_WINDOW_MS;
    return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
  });
}

function confirm(form: string) {
  return observe({ watch: [`form:${form}`] }, (d) => {
    const r = d.get(`form:${form}`) as Request | undefined;
    if (r?.status === "declined") return "cancelled";
    const v = r?.status === "answered" ? r.answer?.value : undefined;
    if (!v) return undefined;
    if (v.decision === "approve") return { event: "approve", assign: { confirmation: v } };
    const reason = v.comment || "The service is not back.";
    return { event: "reject", facts: { reason }, assign: { confirmation: v } };
  });
}
export const PageOnCall = page("ack", ROLE_ONCALL);
export const PageBackup = page("ackBackup", ROLE_BACKUP);
export const Unacknowledged = observe({ watch: ["state:visit"] }, () => "unacknowledged");

export const Escalate = observe({ watch: ["var:escalation", "file:/escalation.md"] }, (d) =>
  d.get("var:escalation") && d.get("file:/escalation.md") ? "escalated" : undefined,
);

/** The agent's work counts only when it answers this round (a rediagnosis must be new). */
export const Diagnose = observe({ watch: ["var:diagnosedRound", "var:round", "var:severity", "file:/diagnosis.md"] }, (d) => {
  const round = (d.get("var:round") as number | undefined) ?? 0;
  return d.get("var:diagnosedRound") === round && d.get("var:severity") && d.get("file:/diagnosis.md") ? "diagnosed" : undefined;
});

export const Decide = observe({ watch: ["form:decide", "form:decideLast", "var:round"] }, (d) => {
  const round = (d.get("var:round") as number | undefined) ?? 0;
  const r = (d.get("form:decide") ?? d.get("form:decideLast")) as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: v.decision } };
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: v.decision } };
  if (v.decision === "rediagnose" && round < MAX_REDIAGNOSES) {
    const reason = v.reason || "The engineer gave no reason.";
    return { event: "rediagnose", facts: { reason }, assign: { decision: v.decision, round: round + 1, rediagnoseReason: reason } };
  }
  return undefined;
});

export const Mitigate = observe({ watch: ["form:actions", "state:visit"] }, (d) => {
  const r = d.get("form:actions") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  if (r?.status !== "answered") return undefined;
  return { event: "recorded", assign: { mitigation: { actions: r.answer?.value?.actions, attempt: d.get("state:visit") } } };
});

export const SeverityRoute = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (!s) return undefined;
  return s === SEV1 ? { event: "sev1", assign: { confirmer: COMMANDER } } : { event: "sev2or3", assign: { confirmer: ENGINEER } };
});

export const CommanderConfirm = confirm("serviceBack");
export const EngineerConfirm = confirm("ownConfirm");
export const Restored = observe({ watch: ["state:visit"] }, () => "restored");

export const PostmortemRoute = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (!s) return undefined;
  return s === SEV3 ? { event: "notNeeded", assign: { postmortemNeeded: false } } : { event: "needed", assign: { postmortemNeeded: true } };
});

export const Postmortem = observe({ watch: ["file:/postmortem.md"] }, (d) => (d.get("file:/postmortem.md") ? "drafted" : undefined));

export const Resolve = observe({ watch: ["var:resolution"] }, (d) => (d.get("var:resolution") ? "resolved" : undefined));
