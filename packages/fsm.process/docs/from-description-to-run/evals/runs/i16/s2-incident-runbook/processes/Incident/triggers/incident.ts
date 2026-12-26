// Incident's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string }; answeredBy?: unknown };
const SEVERITIES = ["SEV1", "SEV2", "SEV3"];
const ON_CALL = "onCall";
const BACKUP = "backup";
const DECLINED = "declined";
const NOBODY = "Neither the on-call nor the backup engineer acknowledged the page within the window";
const sev = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "").toUpperCase();

// An acknowledgement with a window: approve acknowledges; reject or a decline did not act; the clock ends the wait.
const page = (form: string, role: string, last: boolean) =>
  observe({ watch: [`form:${form}`, "clock", "state:enteredAt", "var:ackWindowMs"] }, (d) => {
    const r = d.get(`form:${form}`) as Request | undefined;
    const answered = r?.status === "answered";
    if (answered && r?.answer?.value?.decision === "approve")
      return { event: "acknowledged", assign: { responder: role, answeredBy: r?.answeredBy ?? role } };
    if (r?.status === DECLINED || answered)
      return last ? { event: "declined", assign: { why: `${NOBODY}: the backup engineer declined the page.`, status: DECLINED } } : "declined";
    if (!d.reached(Number(d.get("state:enteredAt")) + Number(d.get("var:ackWindowMs")))) return undefined;
    return last ? { event: "expired", assign: { why: `${NOBODY}.` } } : "expired";
  });
export const PageOnCall = page("ackOnCall", ON_CALL, false);
export const PageBackup = page("ackBackup", BACKUP, true);

export const Acknowledged = observe({ watch: ["state:visit"] }, () => "acknowledged");
export const Unacknowledged = observe({ watch: ["state:visit"] }, () => "unacknowledged");

// The diagnosis check: every fact later steps read (severity routes two decisions), bounded, no person in the loop.
const section = (text: string, heading: string) => {
  const m = new RegExp(`^## ${heading}\\s*$([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "mi").exec(text);
  return m ? m[1].replace(/^Severity:.*$/gim, "").trim() : undefined;
};
export const Diagnose = observe({ watch: ["file:/diagnosis.md", "var:severity", "var:tries"] }, (d) => {
  const text = String(d.get("file:/diagnosis.md") ?? "");
  const severity = sev(d.get("var:severity"));
  const problems: string[] = [];
  if (!section(text, "Probable cause")) problems.push("diagnosis.md has no non-empty section ## Probable cause");
  if (!section(text, "Affected services")) problems.push("diagnosis.md has no section ## Affected services naming a service");
  if (!SEVERITIES.includes(severity)) problems.push(`severity must be SEV1, SEV2 or SEV3, not "${severity}"`);
  else if (!new RegExp(`^Severity:\\s*${severity}\\s*$`, "m").test(text)) problems.push(`diagnosis.md has no line "Severity: ${severity}"`);
  if (!problems.length) return { event: "diagnosed", assign: { tries: 0 } };
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
});

// A choice with text; rediagnose needs a reason and is bounded at two.
const MAX_REDIAGNOSES = 2;
const NEED_REASON = "Say why the diagnosis is wrong to rediagnose.";
const NO_ROUNDS = "No rediagnoses left (the assistant already tried again twice): choose mitigate or false alarm.";
export const Decide = observe({ watch: ["form:decide", "var:rediagnoses"] }, (d) => {
  const r = d.get("form:decide") as Request | undefined;
  if (r?.status === DECLINED)
    return { event: "declined", assign: { why: "The engineer who acknowledged declined to decide on the diagnosis.", status: DECLINED, note: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: v.decision, note: "" } };
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: v.decision, note: "" } };
  const done = Number(d.get("var:rediagnoses") ?? 0);
  if (done >= MAX_REDIAGNOSES) return { event: "noRoundsLeft", assign: { note: NO_ROUNDS } };
  const reason = String(v.reason ?? "").trim();
  if (!reason) return { event: "noReason", assign: { note: NEED_REASON } };
  return { event: "rediagnose", facts: { reason }, assign: { decision: v.decision, feedback: reason, rediagnoses: done + 1, note: "" } };
});

export const Mitigate = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === DECLINED)
    return { event: "declined", assign: { why: "The engineer who acknowledged declined to record the mitigation.", status: DECLINED, note: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const actions = String(v.actions ?? "").trim();
  if (!actions) return { event: "noNotes", assign: { note: "Record what you did." } };
  if (v.serviceBack !== true)
    return { event: "notBack", assign: { mitigation: { actions, serviceBack: false }, note: "Confirm once the service is back." } };
  return { event: "mitigated", assign: { mitigation: { actions, serviceBack: true }, note: "" } };
});

export const ConfirmBy = observe({ watch: ["var:severity"] }, (d) =>
  sev(d.get("var:severity")) === "SEV1" ? { event: "commanderNeeded", assign: { route: "commander" } } : { event: "engineerEnough", assign: { route: "engineer" } });

export const Commander = observe({ watch: ["form:restored"] }, (d) => {
  const r = d.get("form:restored") as Request | undefined;
  if (r?.status === DECLINED)
    return { event: "declined", assign: { why: "The incident commander declined to confirm the SEV1 service is back.", status: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "confirmed", assign: { commanderDecision: "approve" } };
  return { event: "notRestored", facts: { reason: String(v.comment ?? "").trim() || "The incident commander says the service is not back." }, assign: { commanderDecision: "reject" } };
});

export const NeedPostmortem = observe({ watch: ["var:severity"] }, (d) =>
  sev(d.get("var:severity")) === "SEV3" ? { event: "noPostmortem", assign: { route: "none" } } : { event: "postmortemNeeded", assign: { route: "postmortem" } });

const PM_SECTIONS = ["Alert", "Diagnosis", "Mitigation"];
export const Postmortem = observe({ watch: ["file:/postmortem.md", "var:pmTries"] }, (d) => {
  const text = String(d.get("file:/postmortem.md") ?? "");
  const missing = PM_SECTIONS.filter((h) => !section(text, h));
  if (!missing.length) return { event: "drafted", assign: { pmTries: 0 } };
  const pmTries = Number(d.get("var:pmTries") ?? 0) + 1;
  const reason = `Check: postmortem.md has no non-empty section ${missing.map((h) => `## ${h}`).join(", ")}.`;
  return pmTries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { pmTries } };
});

export const PostmortemMissing = observe({ watch: ["state:visit"] }, () => ({ event: "recordedMissing", assign: { notDone: "postmortem" } }));
export const Resolved = observe({ watch: ["state:visit"] }, () => "resolved");
export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) => (String(d.get("file:/escalation.md") ?? "").trim() ? "escalated" : undefined));
