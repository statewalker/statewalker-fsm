// Triggers of the Incident process: one per leaf.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

// The source's acknowledgement window; parameter defaults are not applied, so the fallback is here.
const ACK_WINDOW_MS = 15 * 60_000;
const MAX_REDIAGNOSES = 2;
const ROLE_PRIMARY = "on-call";
const ROLE_BACKUP = "backup-on-call";
const NO_REASON = "Say why the diagnosis is wrong: the assistant needs a reason to try again.";
const LIMIT_REASON = "The assistant already rediagnosed twice: choose mitigate or false alarm.";
const NOT_BACK = "The service is not back yet.";

export const PagePrimary = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:ack"] },
  (d) => {
    const r = d.get("form:ack") as Request | undefined;
    if (r?.status === "declined") return "declined";
    if (r?.status === "answered")
      return { event: "acknowledged", assign: { responder: { name: r.answer?.value?.name, role: ROLE_PRIMARY } } };
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? ACK_WINDOW_MS;
    return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
  },
);

export const PageBackup = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:backupAck"] },
  (d) => {
    const r = d.get("form:backupAck") as Request | undefined;
    if (r?.status === "declined") return "declined";
    if (r?.status === "answered")
      return { event: "acknowledged", assign: { responder: { name: r.answer?.value?.name, role: ROLE_BACKUP } } };
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? ACK_WINDOW_MS;
    return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
  },
);

export const OnCall = observe({ watch: ["state:visit"] }, () => "engaged");
export const NoAck = observe({ watch: ["state:visit"] }, () => "unanswered");

// The agent's diagnosis for this round: the stamp it returns must match the round the loop keeps.
export const Diagnose = observe(
  { watch: ["var:diagnosedRound", "var:round", "var:severity", "file:/diagnosis.md"] },
  (d) => {
    const round = (d.get("var:round") as number | undefined) ?? 0;
    const sev = d.get("var:severity") as string | undefined;
    const ok = d.get("var:diagnosedRound") === round && /^SEV[123]$/.test(sev ?? "") && !!d.get("file:/diagnosis.md");
    return ok ? "diagnosed" : undefined;
  },
);

export const Decide = observe({ watch: ["form:decide", "var:round"] }, (d) => {
  const r = d.get("form:decide") as Request | undefined;
  if (r?.status === "declined") return "declined";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: v } };
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: v } };
  const round = (d.get("var:round") as number | undefined) ?? 0;
  const reason = String(v.reason ?? "").trim();
  if (!reason) return { event: "unusable", facts: { reason: NO_REASON }, assign: { decision: v } };
  if (round >= MAX_REDIAGNOSES) return { event: "unusable", facts: { reason: LIMIT_REASON }, assign: { decision: v } };
  return { event: "rediagnose", facts: { reason }, assign: { decision: v, round: round + 1 } };
});

export const Record = observe({ watch: ["form:mitigation", "var:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined") return "declined";
  const notes = r?.status === "answered" ? String(r.answer?.value?.notes ?? "") : "";
  if (!notes) return undefined;
  const prev = d.get("var:mitigation") as string | undefined;
  return { event: "recorded", assign: { mitigation: prev ? `${prev}\n${notes}` : notes } };
});

export const ConfirmRoute = observe({ watch: ["var:severity"] }, (d) => {
  const sev = d.get("var:severity") as string | undefined;
  if (sev === "SEV1") return { event: "commander", assign: { confirmer: "incident-commander" } };
  if (sev === "SEV2" || sev === "SEV3") return { event: "self", assign: { confirmer: "engineer" } };
  return undefined;
});

export const CommanderConfirm = observe({ watch: ["form:commander"] }, (d) => {
  const r = d.get("form:commander") as Request | undefined;
  if (r?.status === "declined") return "declined";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { confirmation: v } }
    : { event: "reject", facts: { reason: v.comment ?? NOT_BACK }, assign: { confirmation: v } };
});

export const EngineerConfirm = observe({ watch: ["form:confirm"] }, (d) => {
  const r = d.get("form:confirm") as Request | undefined;
  if (r?.status === "declined") return "declined";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { confirmation: v } }
    : { event: "reject", facts: { reason: v.comment ?? NOT_BACK }, assign: { confirmation: v } };
});

export const Restored = observe({ watch: ["state:visit"] }, () => "restored");

export const PostmortemRoute = observe({ watch: ["var:severity"] }, (d) => {
  const sev = d.get("var:severity") as string | undefined;
  if (sev === "SEV1" || sev === "SEV2") return { event: "needed", assign: { postmortemNeeded: true } };
  if (sev === "SEV3") return { event: "skip", assign: { postmortemNeeded: false } };
  return undefined;
});

export const Postmortem = observe({ watch: ["file:/postmortem.md"] }, (d) =>
  d.get("file:/postmortem.md") ? "drafted" : undefined,
);
export const Resolved = observe({ watch: ["file:/resolution.md"] }, (d) =>
  d.get("file:/resolution.md") ? "resolved" : undefined,
);
export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) =>
  d.get("file:/escalation.md") ? "escalated" : undefined,
);
