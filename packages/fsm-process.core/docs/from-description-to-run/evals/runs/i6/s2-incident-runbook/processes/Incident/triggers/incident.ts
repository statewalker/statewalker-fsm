// Triggers of the Incident runbook: one per leaf.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

// The source's 15 minutes; parameter defaults are not applied, so the fallback lives here.
const ACK_WINDOW_MS = 15 * 60_000;
// At most two rediagnoses: rounds 1 (first diagnosis), 2 and 3.
const MAX_ROUND = 3;
const ONCALL = "oncall";
const BACKUP = "backup";
const COMMANDER = "incidentCommander";
const ENGINEER = "engineer";
const BACKUP_NO_ACK = "Neither the on-call engineer nor the backup acknowledged the page within the window.";
const BACKUP_DECLINED = "The backup engineer declined the page after the on-call engineer did not acknowledge.";
const DECISION_DECLINED = "The engineer who acknowledged declined to decide on the diagnosis.";
const MITIGATION_DECLINED = "The engineer who acknowledged declined to record a mitigation.";
const NO_WHY = "Rediagnose needs a reason: say why the diagnosis is wrong.";
const NO_ROUNDS = "No rediagnosis left: the assistant already tried again twice. Choose mitigate or false alarm.";
const NOT_BACK = "The service is not confirmed back: record what else you did.";
const SEV1 = "SEV1";
const SEV3 = "SEV3";

// Severity from the agent's output; an unreadable one counts as SEV1, the strictest.
const sev = (v: unknown) => {
  const m = /SEV\s*([123])/i.exec(String(v ?? ""));
  return m ? `SEV${m[1]}` : SEV1;
};

export const PageOnCall = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:ack"] },
  (d) => {
    const r = d.get("form:ack") as Request | undefined;
    if (r?.status === "declined") return "declined";
    if (r?.status === "answered")
      return { event: "acknowledged", assign: { responder: { role: ONCALL, name: r.answer?.value?.name }, round: 1 } };
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? ACK_WINDOW_MS;
    return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
  },
);

export const PageBackup = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:backupAck"] },
  (d) => {
    const r = d.get("form:backupAck") as Request | undefined;
    if (r?.status === "declined") return { event: "declined", assign: { escalationReason: BACKUP_DECLINED } };
    if (r?.status === "answered")
      return { event: "acknowledged", assign: { responder: { role: BACKUP, name: r.answer?.value?.name }, round: 1 } };
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? ACK_WINDOW_MS;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? { event: "expired", assign: { escalationReason: BACKUP_NO_ACK } }
      : undefined;
  },
);

// The agent echoes the round it diagnosed; the file must exist.
export const Diagnose = observe(
  { watch: ["var:diagnosedRound", "var:round", "file:/diagnosis.md"] },
  (d) => {
    const round = (d.get("var:round") as number | undefined) ?? 1;
    const done = Number(d.get("var:diagnosedRound")) === round && !!d.get("file:/diagnosis.md");
    return done ? "diagnosed" : undefined;
  },
);

export const Decide = observe({ watch: ["form:decision", "var:round"] }, (d) => {
  const r = d.get("form:decision") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { escalationReason: DECISION_DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: v.decision } };
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: v.decision } };
  const why = String(v.why ?? "").trim();
  if (!why) return { event: "unusable", facts: { reason: NO_WHY } };
  const round = (d.get("var:round") as number | undefined) ?? 1;
  if (round >= MAX_ROUND) return { event: "limit", facts: { reason: NO_ROUNDS } };
  return { event: "rediagnose", facts: { reason: why }, assign: { decision: v.decision, round: round + 1 } };
});

export const RecordMitigation = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { escalationReason: MITIGATION_DECLINED } };
  return r?.status === "answered"
    ? { event: "recorded", assign: { mitigation: r.answer?.value?.notes } }
    : undefined;
});

export const BySeverity = observe({ watch: ["var:severity"] }, (d) => {
  const s = sev(d.get("var:severity"));
  if (s === SEV1) return { event: "sev1", assign: { confirmer: COMMANDER } };
  return { event: "sev2or3", assign: { confirmer: ENGINEER } };
});

// An approver who declines does not confirm.
export const CommanderConfirm = observe({ watch: ["form:commander"] }, (d) => {
  const r = d.get("form:commander") as Request | undefined;
  if (r?.status === "declined")
    return { event: "notRestored", facts: { reason: r.answer?.reason || NOT_BACK }, assign: { confirmation: r.status } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "confirmed", assign: { confirmation: v } };
  return { event: "notRestored", facts: { reason: v.comment || NOT_BACK }, assign: { confirmation: v } };
});

export const EngineerConfirm = observe({ watch: ["form:engineer"] }, (d) => {
  const r = d.get("form:engineer") as Request | undefined;
  if (r?.status === "declined")
    return { event: "notRestored", facts: { reason: r.answer?.reason || NOT_BACK }, assign: { confirmation: r.status } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "confirmed", assign: { confirmation: v } };
  return { event: "notRestored", facts: { reason: v.comment || NOT_BACK }, assign: { confirmation: v } };
});

export const NeedPostmortem = observe({ watch: ["var:severity"] }, (d) => {
  const s = sev(d.get("var:severity"));
  if (s === SEV3) return { event: "notNeeded", assign: { postmortemNeeded: false } };
  return { event: "needed", assign: { postmortemNeeded: true } };
});

export const DraftPostmortem = observe({ watch: ["file:/postmortem.md"] }, (d) =>
  d.get("file:/postmortem.md") ? "drafted" : undefined,
);

export const Resolved = observe({ watch: ["state:visit"] }, () => "resolved");

export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) =>
  d.get("file:/escalation.md") ? "escalated" : undefined,
);
