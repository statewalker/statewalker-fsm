// Incident's triggers: one per leaf, named as the state; only `observe` is imported from the engine.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string }; answeredBy?: { kind: string; id: string; name?: string } | "deadline" };
const SEVERITIES = ["SEV1", "SEV2", "SEV3"]; // non-event strings stay in constants (P2)
const ON_CALL = "onCall";
const BACKUP = "backup";
const UNACKNOWLEDGED = "unacknowledged";
const DECLINED = "declined";
const MAX_REDIAGNOSES = 2; // "at most twice": two rediagnoses, three diagnoses in all
const who = (r: Request) => (typeof r.answeredBy === "object" ? r.answeredBy.name ?? r.answeredBy.id : "");
const plain = (s: unknown) => String(s ?? "").replace(/\r/g, "").trim();

// "Answered within a window, else the next person": an approval and a clock on state:enteredAt + ackWindowMs.
function page(d: any, form: string, engineer: string, last: boolean) {
  const r = d.get(form) as Request | undefined;
  const miss = last ? { status: UNACKNOWLEDGED } : {};
  if (r?.status === "declined" || r?.answer?.value?.decision === "reject") return { event: "decline", assign: miss };
  if (r?.status === "answered") return { event: "acknowledged", assign: { engineer, acknowledgedBy: who(r) } };
  return d.reached(Number(d.get("state:enteredAt")) + Number(d.get("var:ackWindowMs"))) ? { event: "expired", assign: miss } : undefined;
}
export const PageOnCall = observe({ watch: ["form:pageOnCall", "clock", "state:enteredAt", "var:ackWindowMs"] }, (d) => page(d, "form:pageOnCall", ON_CALL, false));
export const PageBackup = observe({ watch: ["form:pageBackup", "clock", "state:enteredAt", "var:ackWindowMs"] }, (d) => page(d, "form:pageBackup", BACKUP, true));

// The assistant's diagnosis: every fact later steps read (cause, services, severity), bounded send-back, checkFailed on the third.
function diagnosisProblems(text: string, severity: string, rejected: string): string[] {
  const p: string[] = [];
  const cause = /^## Probable cause[ \t]*\n+([^#\s][^\n]*)/m.exec(text);
  if (!cause) p.push("diagnosis.md has no section ## Probable cause with text under it");
  const services = /^## Affected services[ \t]*\n+((?:- [^\n]+\n?)+)/m.exec(text);
  if (!services) p.push("diagnosis.md has no section ## Affected services listing services as - items");
  const line = /^Severity: (\S+)[ \t]*$/m.exec(text)?.[1] ?? "";
  if (!SEVERITIES.includes(line)) p.push(`diagnosis.md needs a line "Severity: SEV1", "SEV2" or "SEV3", not "${line}"`);
  else if (severity !== line) p.push(`the variable severity ("${severity}") must equal the Severity line (${line})`);
  if (rejected && plain(text) === plain(rejected)) p.push("diagnosis.md is unchanged since the engineer asked for a rediagnosis");
  return p;
}
export const Diagnose = observe({ watch: ["file:/diagnosis.md", "var:severity", "var:tries", "var:rejectedDiagnosis"] }, (d) => {
  const text = String(d.get("file:/diagnosis.md") ?? "");
  const severity = String(d.get("var:severity") ?? "").replace(/["'\s]/g, "").toUpperCase();
  const problems = diagnosisProblems(text, severity, String(d.get("var:rejectedDiagnosis") ?? ""));
  if (!problems.length) return { event: "diagnosed", assign: { sev: severity, tries: 0 } };
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
});

// A choice with text; the rediagnose loop is the engineer's, bounded at two; a third is refused back to the same form.
export const Decide = observe({ watch: ["form:decide", "var:rediagnoses", "file:/diagnosis.md"] }, (d) => {
  const r = d.get("form:decide") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: DECLINED } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "rediagnose") {
    const why = plain(v.why);
    if (!why) return { event: "unusable", assign: { note: "Say why the diagnosis is wrong." } };
    const n = Number(d.get("var:rediagnoses") ?? 0) + 1;
    if (n > MAX_REDIAGNOSES) return { event: "noRoundsLeft", facts: { reason: "No rounds left: the assistant already rediagnosed twice. Choose mitigate or falseAlarm." }, assign: { note: "" } };
    return { event: "rediagnose", facts: { reason: why }, assign: { decision: v.decision, rediagnoseReason: why, rediagnoses: n, note: "", rejectedDiagnosis: String(d.get("file:/diagnosis.md") ?? "") } };
  }
  return { event: v.decision === "mitigate" ? "mitigate" : "falseAlarm", assign: { decision: v.decision, note: "" } };
});

export const Mitigate = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: DECLINED } };
  return r?.status === "answered" ? { event: "recorded", assign: { mitigation: plain(r.answer?.value?.actions) } } : undefined;
});

export const ConfirmBy = observe({ watch: ["var:sev"] }, (d) =>
  d.get("var:sev") === "SEV1" ? { event: "sev1", assign: { route: "commander" } } : { event: "other", assign: { route: "engineer" } });

// A confirmation: approve confirms; reject (the service is not back) goes back to Mitigate with the comment; decline escalates.
function confirm(d: any, form: string, by: string) {
  const r = d.get(form) as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: DECLINED } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "confirmed", assign: { confirmedBy: by } };
  return { event: "notBack", facts: { reason: plain(v.comment) || "The service is not back yet." } };
}
export const CommanderConfirm = observe({ watch: ["form:commanderConfirm"] }, (d) => confirm(d, "form:commanderConfirm", "incidentCommander"));
export const EngineerConfirm = observe({ watch: ["form:engineerConfirm", "var:engineer"] }, (d) => confirm(d, "form:engineerConfirm", String(d.get("var:engineer"))));

export const PostmortemNeeded = observe({ watch: ["var:sev"] }, (d) =>
  d.get("var:sev") === "SEV3" ? { event: "resolved", assign: { route: "none" } } : { event: "needed", assign: { route: "postmortem" } });

export const Postmortem = observe({ watch: ["file:/postmortem.md", "var:sev", "var:pmTries"] }, (d) => {
  const text = String(d.get("file:/postmortem.md") ?? "");
  const problems: string[] = [];
  for (const h of ["Alert", "Diagnosis", "Mitigation"]) if (!new RegExp(`^## ${h}[ \\t]*$`, "m").test(text)) problems.push(`postmortem.md has no section ## ${h}`);
  const sev = String(d.get("var:sev") ?? "");
  if (!text.includes(sev)) problems.push(`postmortem.md does not name the severity ${sev}`);
  if (!problems.length) return { event: "resolved", assign: { pmTries: 0 } };
  const pmTries = Number(d.get("var:pmTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return pmTries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { pmTries } };
});

// The service is back (the goal is met): a failed postmortem ends resolved, naming what is missing.
export const NoPostmortem = observe({ watch: ["state:visit"] }, () =>
  ({ event: "resolved", assign: { postmortemMissing: "postmortem.md was not written: the assistant's draft failed its check three times, failed or ran out of time." } }));

export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) => (d.get("file:/escalation.md") ? "escalated" : undefined));
