import { observe } from "@statewalker/fsm.process/triggers";

type Request = {
  status: string;
  answeredBy?: unknown;
  answer?: { action: string; value?: any; reason?: string };
};

const ONCALL = "the on-call engineer";
const BACKUP = "the backup engineer";
const MAX_TRIES = 3;
const MAX_REDIAGNOSES = 2;

export const PageOnCall = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:ack"] },
  (d) => {
    const r = d.get("form:ack") as Request | undefined;
    if (r?.status === "declined" || (r?.status === "answered" && r.answer?.value?.decision === "reject"))
      return "declined";
    if (r?.status === "answered") {
      const by = r.answeredBy as any;
      const responder = typeof by === "string" ? by : (by?.name ?? by?.id ?? ONCALL);
      return { event: "acknowledged", assign: { responder, responderRole: "onCall" } };
    }
    const window = d.get("var:ackWindowMs") as number;
    return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
  },
);

export const PageBackup = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:backupAck"] },
  (d) => {
    const r = d.get("form:backupAck") as Request | undefined;
    if (r?.status === "declined" || (r?.status === "answered" && r.answer?.value?.decision === "reject"))
      return {
        event: "declined",
        assign: { escalationReason: "Neither engineer acknowledged: the on-call engineer did not, and the backup engineer declined the page." },
      };
    if (r?.status === "answered") {
      const by = r.answeredBy as any;
      const responder = typeof by === "string" ? by : (by?.name ?? by?.id ?? BACKUP);
      return { event: "acknowledged", assign: { responder, responderRole: "backup" } };
    }
    const window = d.get("var:ackWindowMs") as number;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? {
          event: "expired",
          assign: { escalationReason: "Neither engineer acknowledged within the window: the on-call engineer did not, nor did the backup engineer." },
        }
      : undefined;
  },
);

function diagnosisProblems(text: string): string[] {
  const problems: string[] = [];
  if (!/^##\s*Probable cause\s*$/im.test(text)) problems.push("a '## Probable cause' section");
  if (!/^##\s*Affected services\s*$/im.test(text)) problems.push("a '## Affected services' section");
  if (!/^Severity:\s*SEV[123]\s*$/im.test(text)) problems.push("a line 'Severity: SEV1', 'Severity: SEV2' or 'Severity: SEV3'");
  return problems;
}

export const Diagnose = observe({ watch: ["file:/diagnosis.md", "var:diagnoseTries"] }, (d) => {
  const text = d.get("file:/diagnosis.md") as string | undefined;
  if (text === undefined) return undefined;
  const tries = (d.get("var:diagnoseTries") as number | undefined) ?? 0;
  const problems = diagnosisProblems(text);
  if (problems.length === 0) {
    const severity = /^Severity:\s*(SEV[123])\s*$/im.exec(text)?.[1]?.toUpperCase();
    return { event: "diagnosed", assign: { severity, diagnoseTries: 0 } };
  }
  const reason = `diagnosis.md misses ${problems.join(", ")}.`;
  if (tries + 1 >= MAX_TRIES)
    return { event: "checkFailed", assign: { diagnoseTries: tries + 1, diagnosisProblem: reason } };
  return { event: "incomplete", facts: { reason }, assign: { diagnoseTries: tries + 1 } };
});

export const Decide = observe({ watch: ["form:decision", "var:rediagnoses"] }, (d) => {
  const r = d.get("form:decision") as Request | undefined;
  if (r?.status === "declined")
    return {
      event: "declined",
      assign: { escalationReason: "The engineer who acknowledged declined to choose a course after the diagnosis.", note: "" },
    };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const n = (d.get("var:rediagnoses") as number | undefined) ?? 0;
  if (v.decision === "rediagnose") {
    const reason = String(v.reason ?? "").trim();
    if (!reason)
      return { event: "unclear", assign: { note: "Rediagnose needs a reason: say why the diagnosis is wrong." } };
    if (n >= MAX_REDIAGNOSES)
      return {
        event: "limitReached",
        assign: { note: "No rediagnoses left: the assistant already tried again twice. Choose mitigate or falseAlarm." },
      };
    return {
      event: "rediagnose",
      facts: { reason },
      assign: { decision: "rediagnose", rediagnoses: n + 1, rediagnoseReason: reason, diagnoseTries: 0, note: "" },
    };
  }
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: "falseAlarm", note: "" } };
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: "mitigate", note: "" } };
  return undefined;
});

export const RecordMitigation = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { escalationReason: "The engineer declined to record a mitigation." } };
  return r?.status === "answered" ? { event: "recorded", assign: { mitigation: r.answer?.value } } : undefined;
});

export const BySeverity = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (s === "SEV1") return { event: "sev1", assign: { confirmer: "incidentCommander" } };
  if (s === "SEV2" || s === "SEV3") return { event: "lower", assign: { confirmer: "engineer" } };
  return undefined;
});

export const CommanderConfirm = observe({ watch: ["form:commander"] }, (d) => {
  const r = d.get("form:commander") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { escalationReason: "The incident commander declined to confirm the service is back." } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { mitigationConfirmedBy: "incidentCommander" } };
  const reason = String(v.comment ?? "").trim() || "The incident commander says the service is not back yet.";
  return { event: "reject", facts: { reason } };
});

export const EngineerConfirm = observe({ watch: ["form:engineer"] }, (d) => {
  const r = d.get("form:engineer") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { escalationReason: "The engineer declined to confirm the service is back." } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { mitigationConfirmedBy: "engineer" } };
  const reason = String(v.comment ?? "").trim() || "The engineer says the service is not back yet.";
  return { event: "reject", facts: { reason } };
});

export const Restored = observe({ watch: ["state:visit"] }, () => "mitigated");

export const NeedsPostmortem = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (s === "SEV1" || s === "SEV2") return { event: "needed", assign: { postmortemRoute: "postmortem" } };
  if (s === "SEV3") return { event: "notNeeded", assign: { postmortemRoute: "none" } };
  return undefined;
});

export const Postmortem = observe({ watch: ["file:/postmortem.md"] }, (d) => {
  const text = d.get("file:/postmortem.md") as string | undefined;
  return text?.trim() ? "drafted" : undefined;
});

export const Resolved = observe({ watch: ["state:visit", "var:severity", "file:/postmortem.md"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  const pm = d.get("file:/postmortem.md") as string | undefined;
  const postmortemStatus = s === "SEV3" ? "notNeeded" : pm?.trim() ? "drafted" : "missing";
  return { event: "resolved", assign: { postmortemStatus } };
});

export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) =>
  d.get("file:/escalation.md") ? "escalated" : undefined,
);
