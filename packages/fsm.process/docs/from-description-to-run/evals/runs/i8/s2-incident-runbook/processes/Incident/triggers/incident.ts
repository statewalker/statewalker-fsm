// Triggers of the Incident runbook: one per leaf.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const SEVERITIES = ["SEV1", "SEV2", "SEV3"];
const DIAGNOSIS_SECTIONS = ["## Probable cause", "## Affected services", "## Severity"];
const POSTMORTEM_SECTIONS = ["## Alert", "## Diagnosis", "## Mitigation"];
const DEFAULT_WINDOW_MS = 900000; // 15 minutes, the source's value

export const Page = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:ack"] },
  (d) => {
    const r = d.get("form:ack") as Request | undefined;
    if (r?.status === "declined" || (r?.status === "answered" && r.answer?.value?.decision === "reject"))
      return { event: "declined", assign: { ackAnswer: "declined" } };
    if (r?.status === "answered")
      return {
        event: "acknowledged",
        assign: { responder: "oncall", ackAnswer: "acknowledged", diagTries: 0, rediagnoses: 0 },
      };
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? DEFAULT_WINDOW_MS;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? { event: "expired", assign: { ackAnswer: "expired" } }
      : undefined;
  },
);

export const PageBackup = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:backupAck"] },
  (d) => {
    const r = d.get("form:backupAck") as Request | undefined;
    if (r?.status === "declined" || (r?.status === "answered" && r.answer?.value?.decision === "reject"))
      return {
        event: "declined",
        assign: {
          ackAnswer: "declined",
          escalationReason: "Nobody acknowledged: the on-call engineer did not, and the backup engineer declined the page.",
        },
      };
    if (r?.status === "answered")
      return {
        event: "acknowledged",
        assign: { responder: "backup", ackAnswer: "acknowledged", diagTries: 0, rediagnoses: 0 },
      };
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? DEFAULT_WINDOW_MS;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? {
          event: "expired",
          assign: {
            ackAnswer: "expired",
            escalationReason: "Nobody acknowledged within 15 minutes: neither the on-call nor the backup engineer.",
          },
        }
      : undefined;
  },
);

export const Diagnose = observe(
  { watch: ["file:/diagnosis.md", "var:severity", "var:diagTries"] },
  (d) => {
    const text = (d.get("file:/diagnosis.md") as string | undefined) ?? "";
    const severity = d.get("var:severity") as string | undefined;
    const missing = DIAGNOSIS_SECTIONS.filter((s) => !text.includes(s));
    let problem = "";
    if (missing.length) problem = `diagnosis.md has no section ${missing.join(", ")}`;
    else if (!severity || !SEVERITIES.includes(severity))
      problem = `the severity "${severity ?? ""}" is not one of SEV1, SEV2, SEV3`;
    else if (!text.includes(severity)) problem = `diagnosis.md does not state the severity ${severity}`;
    if (!problem) return "diagnosed";
    const tries = ((d.get("var:diagTries") as number | undefined) ?? 0) + 1;
    if (tries >= 3)
      return {
        event: "failed",
        assign: { escalationReason: `The assistant could not produce a complete diagnosis: ${problem}.` },
      };
    return { event: "incomplete", facts: { reason: `${problem}.` }, assign: { diagTries: tries } };
  },
);

export const Decide = observe({ watch: ["form:decision", "var:rediagnoses"] }, (d) => {
  const r = d.get("form:decision") as Request | undefined;
  if (r?.status === "declined")
    return {
      event: "cancelled",
      assign: { decision: "declined", escalationReason: "The engineer who acknowledged declined to decide on the diagnosis." },
    };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: "mitigate", decideNote: "" } };
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: "falseAlarm", decideNote: "" } };
  const reason = String(v.reason ?? "").trim();
  if (!reason)
    return {
      event: "unclear",
      assign: { decision: "rediagnose", decideNote: "Say why the diagnosis is wrong, so the assistant can try again." },
    };
  const rounds = (d.get("var:rediagnoses") as number | undefined) ?? 0;
  if (rounds >= 2)
    return {
      event: "noRoundsLeft",
      assign: { decision: "rediagnose", decideNote: "No rediagnoses left (at most twice): choose mitigate or false alarm." },
    };
  return {
    event: "rediagnose",
    facts: { reason },
    assign: { decision: "rediagnose", rediagnoses: rounds + 1, diagTries: 0, decideNote: "" },
  };
});

export const Record = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined")
    return {
      event: "cancelled",
      assign: { escalationReason: "The engineer declined to record the mitigation." },
    };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const notes = String(v.notes ?? "").trim();
  if (!notes) return { event: "unclear", assign: { recordNote: "Record what you did to mitigate the incident." } };
  return { event: "recorded", assign: { mitigation: { notes, confirmed: v.confirmed === true }, recordNote: "" } };
});

export const Check = observe({ watch: ["var:severity", "var:mitigation"] }, (d) => {
  const severity = d.get("var:severity") as string | undefined;
  const m = d.get("var:mitigation") as { confirmed?: boolean } | undefined;
  if (!m || !severity) return undefined;
  if (severity === "SEV1") return { event: "commanderNeeded", assign: { confirmBy: "commander" } };
  if (m.confirmed === true) return { event: "selfConfirmed", assign: { confirmBy: "engineer" } };
  return {
    event: "unconfirmed",
    assign: { confirmBy: "engineer", recordNote: `${severity}: confirm that the service is back (your own confirmation is enough).` },
  };
});

export const Commander = observe({ watch: ["form:restored"] }, (d) => {
  const r = d.get("form:restored") as Request | undefined;
  if (r?.status === "declined")
    return {
      event: "cancelled",
      assign: { commanderAnswer: "declined", escalationReason: "The incident commander declined to confirm the service is back." },
    };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { commanderAnswer: "approve" } };
  const comment = String(v.comment ?? "").trim() || "The incident commander says the service is not back.";
  return {
    event: "reject",
    facts: { reason: comment },
    assign: { commanderAnswer: "reject", recordNote: `Incident commander: ${comment}` },
  };
});

export const Restored = observe({ watch: ["state:visit"] }, () => "restored");

export const NeedPostmortem = observe({ watch: ["var:severity"] }, (d) => {
  const severity = d.get("var:severity") as string | undefined;
  if (severity === "SEV1" || severity === "SEV2")
    return { event: "needed", assign: { postmortemNeeded: true, pmTries: 0 } };
  if (severity === "SEV3") return { event: "notNeeded", assign: { postmortemNeeded: false } };
  return undefined;
});

export const Postmortem = observe({ watch: ["file:/postmortem.md", "var:pmTries"] }, (d) => {
  const text = (d.get("file:/postmortem.md") as string | undefined) ?? "";
  const missing = POSTMORTEM_SECTIONS.filter((s) => !text.includes(s));
  if (!missing.length) return "drafted";
  const tries = ((d.get("var:pmTries") as number | undefined) ?? 0) + 1;
  if (tries >= 3) return "failed";
  return {
    event: "incomplete",
    facts: { reason: `postmortem.md has no section ${missing.join(", ")}.` },
    assign: { pmTries: tries },
  };
});

export const Resolved = observe({ watch: ["state:visit"] }, () => "resolved");

export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) =>
  d.get("file:/escalation.md") ? "escalated" : undefined,
);
