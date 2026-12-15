// Triggers of the Incident runbook. Values that are not events live in constants (P2).
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const ACK_WINDOW_MS = 15 * 60_000; // the source's 15 minutes; ackWindowMs overrides it
const MAX_ROUNDS = 3; // the first diagnosis plus "at most twice" rediagnosed
const MAX_TRIES = 3; // checks of one diagnosis round before it fails
const ON_CALL = "onCall";
const BACKUP = "backup";
const ACKNOWLEDGED = "acknowledged";
const EXPIRED = "expired";
const DECLINED = "declined";
const APPROVED = "approved";
const REJECTED = "rejected";
const NONE = "";
const INCIDENT_COMMANDER = "incidentCommander";
const ENGINEER = "engineer";
const NEEDED = "needed";
const NOT_NEEDED = "notNeeded";
const WHY_NO_ACK = "Neither the on-call engineer nor the backup engineer acknowledged the page in time.";
const WHY_DECIDE_DECLINED = "The engineer who acknowledged declined to decide on the diagnosis.";
const WHY_MITIGATION_DECLINED = "The engineer who acknowledged declined to record a mitigation.";
const WHY_DIAGNOSIS_INCOMPLETE = "The assistant's diagnosis stayed incomplete after three tries.";
const NO_REASON = "Rediagnose needs a reason: say why the diagnosis is wrong.";
const NO_ROUNDS = "No rediagnoses left: the assistant already tried again twice. Choose mitigate or false alarm.";
const IC_NOT_BACK = "The incident commander did not confirm that the service is back.";
const ENGINEER_NOT_BACK = "The engineer did not confirm that the service is back.";

// What is wrong with a diagnosis, or "" when it meets the outcome.
function diagnosisProblem(text: string, severity: unknown): string {
  const line = /^Severity:\s*(SEV[123])\s*$/m.exec(text)?.[1];
  if (!text) return "diagnosis.md was not written.";
  if (!line) return "diagnosis.md has no line 'Severity: SEV1', 'SEV2' or 'SEV3'.";
  if (severity !== line) return `The severity variable (${String(severity)}) is not the severity in diagnosis.md (${line}).`;
  const cause = /^## Probable cause\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(text)?.[1]?.trim();
  if (!cause) return "diagnosis.md has no probable cause under '## Probable cause'.";
  const services = /^## Affected services\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(text)?.[1] ?? "";
  if (!/^- \S/m.test(services)) return "diagnosis.md lists no affected service under '## Affected services'.";
  return "";
}

export const Page = observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:ack"] }, (d) => {
  const r = d.get("form:ack") as Request | undefined;
  if (r?.status === "answered")
    return {
      event: "acknowledged",
      assign: { acknowledgedBy: { name: r.answer?.value?.name, role: ON_CALL }, onCallPage: ACKNOWLEDGED, round: 1, attempt: 1, tries: 0 },
    };
  if (r?.status === "declined") return { event: "notAcknowledged", assign: { onCallPage: DECLINED } };
  const window = (d.get("var:ackWindowMs") as number | undefined) ?? ACK_WINDOW_MS;
  if (!d.reached((d.get("state:enteredAt") as number) + window)) return undefined;
  return { event: "notAcknowledged", assign: { onCallPage: EXPIRED } };
});

export const PageBackup = observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:backupAck"] }, (d) => {
  const r = d.get("form:backupAck") as Request | undefined;
  if (r?.status === "answered")
    return {
      event: "acknowledged",
      assign: { acknowledgedBy: { name: r.answer?.value?.name, role: BACKUP }, backupPage: ACKNOWLEDGED, round: 1, attempt: 1, tries: 0 },
    };
  if (r?.status === "declined") return { event: "notAcknowledged", assign: { backupPage: DECLINED, why: WHY_NO_ACK } };
  const window = (d.get("var:ackWindowMs") as number | undefined) ?? ACK_WINDOW_MS;
  if (!d.reached((d.get("state:enteredAt") as number) + window)) return undefined;
  return { event: "notAcknowledged", assign: { backupPage: EXPIRED, why: WHY_NO_ACK } };
});

// The agent echoes the attempt it answered (its stamp); a stale stamp means the agent has not answered yet.
export const Diagnose = observe(
  { watch: ["var:diagnosedAttempt", "var:attempt", "var:tries", "var:severity", "file:/diagnosis.md"] },
  (d) => {
    const attempt = d.get("var:attempt") as number;
    if (Number(d.get("var:diagnosedAttempt")) !== attempt) return undefined;
    const problem = diagnosisProblem((d.get("file:/diagnosis.md") as string | undefined) ?? "", d.get("var:severity"));
    if (!problem) return "diagnosed";
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    if (tries >= MAX_TRIES) return { event: "failed", assign: { why: WHY_DIAGNOSIS_INCOMPLETE } };
    return { event: "incomplete", facts: { reason: problem }, assign: { tries, attempt: attempt + 1 } };
  },
);

export const Decide = observe({ watch: ["form:decide", "var:round", "var:attempt"] }, (d) => {
  const r = d.get("form:decide") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { decision: DECLINED, note: NONE, why: WHY_DECIDE_DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: v.decision, note: NONE } };
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: v.decision, note: NONE } };
  const round = (d.get("var:round") as number | undefined) ?? 1;
  const reason = String(v.reason ?? NONE).trim();
  if (!reason) return { event: "unusable", assign: { decision: v.decision, note: NO_REASON } };
  if (round >= MAX_ROUNDS) return { event: "unusable", assign: { decision: v.decision, note: NO_ROUNDS } };
  const attempt = (d.get("var:attempt") as number | undefined) ?? 1;
  return {
    event: "rediagnose",
    facts: { reason },
    assign: { decision: v.decision, note: NONE, round: round + 1, attempt: attempt + 1, tries: 0 },
  };
});

export const RecordMitigation = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { why: WHY_MITIGATION_DECLINED } };
  const actions = r?.status === "answered" ? r.answer?.value?.actions : undefined;
  return actions ? { event: "recorded", assign: { mitigation: actions } } : undefined;
});

export const BySeverity = observe({ watch: ["var:severity", "state:visit"] }, (d) => {
  const severity = d.get("var:severity") as string | undefined;
  if (!severity) return undefined;
  if (severity === "SEV1") return { event: "sev1", assign: { confirmBy: INCIDENT_COMMANDER } };
  return { event: "sev2or3", assign: { confirmBy: ENGINEER } };
});

export const CommanderConfirm = observe({ watch: ["form:commander"] }, (d) => {
  const r = d.get("form:commander") as Request | undefined;
  if (r?.status === "declined") return { event: "notRestored", facts: { reason: IC_NOT_BACK }, assign: { confirmAnswer: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "confirmed", assign: { confirmedBy: INCIDENT_COMMANDER, confirmAnswer: APPROVED } };
  const reason = v.comment ? `${IC_NOT_BACK} ${v.comment}` : IC_NOT_BACK;
  return { event: "notRestored", facts: { reason }, assign: { confirmAnswer: REJECTED } };
});

export const EngineerConfirm = observe({ watch: ["form:engineerConfirm"] }, (d) => {
  const r = d.get("form:engineerConfirm") as Request | undefined;
  if (r?.status === "declined") return { event: "notRestored", facts: { reason: ENGINEER_NOT_BACK }, assign: { confirmAnswer: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "confirmed", assign: { confirmedBy: ENGINEER, confirmAnswer: APPROVED } };
  const reason = v.comment ? `${ENGINEER_NOT_BACK} ${v.comment}` : ENGINEER_NOT_BACK;
  return { event: "notRestored", facts: { reason }, assign: { confirmAnswer: REJECTED } };
});

export const Restored = observe({ watch: ["state:visit"] }, () => "restored");

export const NeedsPostmortem = observe({ watch: ["var:severity", "state:visit"] }, (d) => {
  const severity = d.get("var:severity") as string | undefined;
  if (!severity) return undefined;
  if (severity === "SEV3") return { event: "notNeeded", assign: { postmortem: NOT_NEEDED } };
  return { event: "needed", assign: { postmortem: NEEDED } };
});

export const DraftPostmortem = observe({ watch: ["file:/postmortem.md"] }, (d) => {
  const text = d.get("file:/postmortem.md") as string | undefined;
  if (!text) return undefined;
  const complete = ["## Alert", "## Diagnosis", "## Mitigation"].every((h) => new RegExp(`^${h}\\s*$`, "m").test(text));
  if (complete) return "drafted";
  return "failed";
});

export const Resolved = observe({ watch: ["state:visit"] }, () => "resolved");

export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) => (d.get("file:/escalation.md") ? "escalated" : undefined));
