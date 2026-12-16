// Triggers of the Incident process: one per leaf.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const SEVERITIES = ["SEV1", "SEV2", "SEV3"];
const SECTIONS = ["## Probable cause", "## Affected services", "## Severity"];
const POSTMORTEM_SECTIONS = ["## Summary", "## Cause", "## Impact", "## Mitigation"];
const MAX_TRIES = 3;
const MAX_REDIAGNOSES = 2;
const normSev = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "").toUpperCase();

// Paging: an acknowledgement (approve) within the window; a reject or a declined form is not one.
export const Page = observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:page"] }, (d) => {
  const r = d.get("form:page") as Request | undefined;
  if (r?.status === "declined") return "declined";
  if (r?.status === "answered") {
    return r.answer?.value?.decision === "approve"
      ? { event: "acknowledged", assign: { responder: "oncall", tries: 0, rediagnoses: 0 } }
      : "declined";
  }
  const window = (d.get("var:ackWindowMs") as number | undefined) ?? 900000;
  return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
});

export const PageBackup = observe({ watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:backupPage"] }, (d) => {
  const r = d.get("form:backupPage") as Request | undefined;
  if (r?.status === "declined") return "declined";
  if (r?.status === "answered") {
    return r.answer?.value?.decision === "approve"
      ? { event: "acknowledged", assign: { responder: "backup", tries: 0, rediagnoses: 0 } }
      : "declined";
  }
  const window = (d.get("var:ackWindowMs") as number | undefined) ?? 900000;
  return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
});

export const Unanswered = observe({ watch: ["state:visit"] }, () => ({
  event: "unacknowledged",
  assign: { escalationReason: "Neither the on-call nor the backup engineer acknowledged the page within 15 minutes." },
}));

// Diagnose: the three sections, a severity SEV1..SEV3 named in the file, and a revision after a rediagnosis.
export const Diagnose = observe(
  { watch: ["file:/diagnosis.md", "var:severity", "var:lastDiagnosis", "var:tries"] },
  (d) => {
    const text = d.get("file:/diagnosis.md") as string | undefined;
    if (text === undefined) return undefined;
    const sev = normSev(d.get("var:severity"));
    const last = d.get("var:lastDiagnosis") as string | undefined;
    const tries = (d.get("var:tries") as number | undefined) ?? 0;
    const missing = SECTIONS.filter((s) => !text.includes(s));
    let problem = "";
    if (missing.length) problem = `diagnosis.md has no section ${missing.join(", ")}`;
    else if (!SEVERITIES.includes(sev)) problem = `the severity "${String(d.get("var:severity"))}" is not one of SEV1, SEV2, SEV3`;
    else if (!text.includes(sev)) problem = `diagnosis.md does not name the severity ${sev}`;
    else if (last !== undefined && last === text) problem = "diagnosis.md is the same as the diagnosis the engineer sent back";
    if (!problem) return { event: "diagnosed", assign: { sev, lastDiagnosis: text, tries: 0 } };
    if (tries + 1 >= MAX_TRIES) {
      return { event: "failed", assign: { tries: tries + 1, escalationReason: `The diagnosis failed its check ${MAX_TRIES} times: ${problem}.` } };
    }
    return { event: "invalid", facts: { reason: `The diagnosis was not usable: ${problem}.` }, assign: { tries: tries + 1 } };
  },
);

// Decide: mitigate, false alarm, or rediagnose with a reason, at most twice.
export const Decide = observe({ watch: ["form:decision", "var:rediagnoses"] }, (d) => {
  const r = d.get("form:decision") as Request | undefined;
  if (r?.status === "declined") {
    return { event: "declined", assign: { escalationReason: `The engineer who acknowledged declined to decide: ${r.answer?.reason ?? "no reason given"}.` } };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const used = (d.get("var:rediagnoses") as number | undefined) ?? 0;
  if (v.decision === "rediagnose") {
    const reason = String(v.reason ?? "").trim();
    if (!reason) return { event: "unclear", assign: { decision: v, decideNote: "Say why the diagnosis is wrong, or choose mitigate or false alarm." } };
    if (used >= MAX_REDIAGNOSES) return { event: "noRoundsLeft", assign: { decision: v, decideNote: "No rediagnosis left (two were used): choose mitigate or false alarm." } };
    return { event: "rediagnose", facts: { reason: `The engineer says the diagnosis is wrong: ${reason}` }, assign: { decision: v, decideNote: "", rediagnoses: used + 1, tries: 0 } };
  }
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: v, decideNote: "" } };
  return { event: "mitigate", assign: { decision: v, decideNote: "" } };
});

// Mitigation
export const Mitigate = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined") {
    return { event: "declined", assign: { escalationReason: `The engineer declined to record a mitigation: ${r.answer?.reason ?? "no reason given"}.` } };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const actions = String(v.actions ?? "").trim();
  if (!actions) return { event: "unclear", assign: { mitigateNote: "Write what you did: the account was blank." } };
  return { event: "recorded", assign: { mitigation: actions, mitigateNote: "" } };
});

export const ConfirmRoute = observe({ watch: ["var:sev"] }, (d) => {
  const sev = d.get("var:sev") as string | undefined;
  if (sev === undefined) return undefined;
  return sev === "SEV1"
    ? { event: "commander", assign: { confirmer: "incidentCommander" } }
    : { event: "engineer", assign: { confirmer: "engineer" } };
});

export const CommanderConfirm = observe({ watch: ["form:serviceBack"] }, (d) => {
  const r = d.get("form:serviceBack") as Request | undefined;
  if (r?.status === "declined") {
    return { event: "declined", facts: { reason: `The incident commander did not confirm: ${r.answer?.reason ?? "no reason given"}` } };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "confirmed", assign: { confirmation: { by: "incidentCommander", comment: v.comment ?? "" } } };
  return { event: "notBack", facts: { reason: `The incident commander says the service is not back: ${v.comment ?? "no comment"}` } };
});

export const EngineerConfirm = observe({ watch: ["form:engineerBack"] }, (d) => {
  const r = d.get("form:engineerBack") as Request | undefined;
  if (r?.status === "declined") {
    return { event: "declined", facts: { reason: `The engineer did not confirm: ${r.answer?.reason ?? "no reason given"}` } };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "confirmed", assign: { confirmation: { by: "engineer", comment: v.comment ?? "" } } };
  return { event: "notBack", facts: { reason: `The engineer says the service is not back: ${v.comment ?? "no comment"}` } };
});

export const PostmortemRoute = observe({ watch: ["var:sev"] }, (d) => {
  const sev = d.get("var:sev") as string | undefined;
  if (sev === undefined) return undefined;
  return sev === "SEV3"
    ? { event: "notNeeded", assign: { postmortemRoute: "notNeeded" } }
    : { event: "needed", assign: { postmortemRoute: "needed" } };
});

// Postmortem: no outside effect, but no loop either: a draft that misses the severity or a section fails.
export const Postmortem = observe({ watch: ["file:/postmortem.md", "var:sev"] }, (d) => {
  const text = d.get("file:/postmortem.md") as string | undefined;
  if (text === undefined) return undefined;
  const sev = d.get("var:sev") as string;
  const ok = text.includes(sev) && POSTMORTEM_SECTIONS.every((s) => text.includes(s));
  return ok ? "drafted" : "failed";
});

export const Resolve = observe({ watch: ["file:/incident.md"] }, (d) => (d.get("file:/incident.md") ? "resolved" : undefined));
export const Close = observe({ watch: ["file:/incident.md"] }, (d) => (d.get("file:/incident.md") ? "falseAlarm" : undefined));
export const Escalate = observe({ watch: ["file:/incident.md"] }, (d) => (d.get("file:/incident.md") ? "escalated" : undefined));
