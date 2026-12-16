// Triggers of the Incident process (one per leaf).
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

// Parameter defaults are not applied: the source's 15 minutes is the fallback here.
const ACK_WINDOW_MS = 15 * 60_000;
const ROLE_PRIMARY = { role: "on-call" };
const ROLE_BACKUP = { role: "backup" };
const MAX_REDIAGNOSES = 2;
const NO_ACK_PRIMARY = "The on-call engineer did not acknowledge within the window.";
const DECLINED_PRIMARY = "The on-call engineer declined the page.";
const NO_ACK_BOTH = "Neither the on-call engineer nor the backup acknowledged within 15 minutes.";
const DECLINED_BACKUP = "The backup engineer declined the page after the on-call engineer did not acknowledge.";
const NO_REASON = "Say why the diagnosis is wrong to get a new one.";
const NO_ROUNDS = "No rediagnosis rounds left (at most twice): choose mitigate or false alarm.";
const DECISION_DECLINED = "The responder declined to decide on the diagnosis.";
const MITIGATION_DECLINED = "The engineer declined to record a mitigation.";
const COMMANDER_DECLINED = "The incident commander declined to confirm the service is back (SEV1).";
const COMMANDER_NO_REASON = "The incident commander says the service is not back.";
const SEV1 = "SEV1";
const SEV3 = "SEV3";
const BY_COMMANDER = "commander";
const BY_ENGINEER = "engineer";
const DEC_REDIAGNOSE = "rediagnose";
const DEC_MITIGATE = "mitigate";

const expiredAt = (d: { get(k: string): unknown }) =>
  ((d.get("state:enteredAt") as number) ?? 0) + ((d.get("var:ackWindowMs") as number | undefined) ?? ACK_WINDOW_MS);

export const PagePrimary = observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:ack"] }, (d) => {
  const r = d.get("form:ack") as Request | undefined;
  if (r?.status === "answered") return { event: "acknowledged", assign: { responder: { name: r.answer?.value?.name, ...ROLE_PRIMARY } } };
  if (r?.status === "declined") return { event: "passed", facts: { reason: DECLINED_PRIMARY }, assign: { pageNote: DECLINED_PRIMARY } };
  return d.reached(expiredAt(d)) ? { event: "passed", facts: { reason: NO_ACK_PRIMARY }, assign: { pageNote: NO_ACK_PRIMARY } } : undefined;
});

export const PageBackup = observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:backupAck"] }, (d) => {
  const r = d.get("form:backupAck") as Request | undefined;
  if (r?.status === "answered") return { event: "acknowledged", assign: { responder: { name: r.answer?.value?.name, ...ROLE_BACKUP } } };
  if (r?.status === "declined") return { event: "noAck", facts: { reason: DECLINED_BACKUP }, assign: { escalationReason: DECLINED_BACKUP } };
  return d.reached(expiredAt(d)) ? { event: "noAck", facts: { reason: NO_ACK_BOTH }, assign: { escalationReason: NO_ACK_BOTH } } : undefined;
});

// The agent's stamp (diagnosedRound) must match the round the loop keeps: only this round's diagnosis counts.
export const Diagnose = observe({ watch: ["var:severity", "var:diagnosedRound", "var:round", "file:/diagnosis.md"] }, (d) => {
  const round = (d.get("var:round") as number | undefined) ?? 0;
  const stamp = Number(d.get("var:diagnosedRound"));
  const severity = String(d.get("var:severity") ?? "");
  return d.get("file:/diagnosis.md") && stamp === round && /^SEV[123]$/.test(severity) ? "diagnosed" : undefined;
});

export const Decide = observe({ watch: ["form:decision", "var:round"] }, (d) => {
  const r = d.get("form:decision") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", facts: { reason: DECISION_DECLINED }, assign: { escalationReason: DECISION_DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const round = (d.get("var:round") as number | undefined) ?? 0;
  if (v.decision === DEC_REDIAGNOSE) {
    const why = String(v.reason ?? "").trim();
    if (!why) return { event: "unusable", facts: { reason: NO_REASON }, assign: { decision: v } };
    if (round >= MAX_REDIAGNOSES) return { event: "unusable", facts: { reason: NO_ROUNDS }, assign: { decision: v } };
    return { event: "rediagnose", facts: { reason: why }, assign: { decision: v, round: round + 1 } };
  }
  if (v.decision === DEC_MITIGATE) return { event: "mitigate", assign: { decision: v } };
  return { event: "falseAlarm", assign: { decision: v } };
});

export const Mitigate = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", facts: { reason: MITIGATION_DECLINED }, assign: { escalationReason: MITIGATION_DECLINED } };
  return r?.status === "answered" ? { event: "recorded", assign: { mitigation: r.answer?.value } } : undefined;
});

export const Confirmation = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (!s) return undefined;
  return s === SEV1 ? { event: "sev1", assign: { confirmBy: BY_COMMANDER } } : { event: "minor", assign: { confirmBy: BY_ENGINEER } };
});

export const Commander = observe({ watch: ["form:restored"] }, (d) => {
  const r = d.get("form:restored") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", facts: { reason: COMMANDER_DECLINED }, assign: { escalationReason: COMMANDER_DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { commanderReview: v } };
  return { event: "reject", facts: { reason: v.comment || COMMANDER_NO_REASON }, assign: { commanderReview: v } };
});

export const Restored = observe({ watch: ["state:visit"] }, () => "restored");

export const PostmortemCheck = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (!s) return undefined;
  return s === SEV3 ? { event: "skip", assign: { postmortemNeeded: false } } : { event: "needed", assign: { postmortemNeeded: true } };
});

export const Postmortem = observe({ watch: ["file:/postmortem.md"] }, (d) => (d.get("file:/postmortem.md") ? "drafted" : undefined));

export const Resolve = observe({ watch: ["state:visit"] }, () => "resolved");

export const Escalate = observe({ watch: ["state:visit"] }, () => "escalated");
