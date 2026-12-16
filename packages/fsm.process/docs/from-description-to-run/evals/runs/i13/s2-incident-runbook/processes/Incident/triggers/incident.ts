// Triggers of the Incident process (the on-call runbook).
import { observe } from "@statewalker/fsm.process/triggers";

type Request = {
  status: string;
  answer?: { action: string; value?: any; reason?: string };
  answeredBy?: { kind: string; id: string; name?: string } | "deadline";
};

const NOBODY = "nobody acknowledged";
const DECLINED = "declined";
const MAX_REDIAGNOSES = 2;
const MAX_TRIES = 3;
const DIAGNOSIS_CHECK = "Check: diagnosis.md must have a '## Probable cause' section, a '## Affected services' section and a line 'Severity: SEV1', 'Severity: SEV2' or 'Severity: SEV3'. Missing: ";
const POSTMORTEM_CHECK = "Check: postmortem.md must have the sections '## Alert', '## Diagnosis' and '## Mitigation'. Missing: ";

const who = (r: Request | undefined, role: string) => {
  const by = r?.answeredBy;
  const name = by && by !== "deadline" ? (by.name ?? by.id) : undefined;
  return { role, name: name ?? role };
};
const section = (text: string, heading: string) => {
  const m = new RegExp(`^## ${heading}\\s*$([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(text);
  return m ? m[1].trim() : undefined;
};
const diagnosisProblems = (text: string) => {
  const problems: string[] = [];
  if (!section(text, "Probable cause")) problems.push("the Probable cause section");
  if (!section(text, "Affected services")) problems.push("the Affected services section");
  if (!/^\**Severity:?\**:?\s*SEV[123]\b/im.test(text)) problems.push("the Severity line");
  return problems;
};
const postmortemProblems = (text: string) =>
  ["Alert", "Diagnosis", "Mitigation"].filter((h) => !section(text, h)).map((h) => `the ${h} section`);

// A page: acknowledged, declined (did not acknowledge), or the window passed
export const PageOnCall = observe(
  { watch: ["form:ackOnCall", "clock", "state:enteredAt", "var:ackWindowMs"] },
  (d) => {
    const r = d.get("form:ackOnCall") as Request | undefined;
    if (r?.status === "answered" && r.answer?.value?.decision === "approve")
      return { event: "acknowledged", assign: { responder: who(r, "on-call engineer") } };
    if (r?.status === "declined" || r?.status === "answered") return "declined";
    const window = d.get("var:ackWindowMs") as number;
    return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
  },
);
export const PageBackup = observe(
  { watch: ["form:ackBackup", "clock", "state:enteredAt", "var:ackWindowMs"] },
  (d) => {
    const r = d.get("form:ackBackup") as Request | undefined;
    if (r?.status === "answered" && r.answer?.value?.decision === "approve")
      return { event: "acknowledged", assign: { responder: who(r, "backup engineer") } };
    if (r?.status === "declined" || r?.status === "answered")
      return { event: "declined", assign: { escalationReason: NOBODY } };
    const window = d.get("var:ackWindowMs") as number;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? { event: "expired", assign: { escalationReason: NOBODY } }
      : undefined;
  },
);

// The agent's diagnosis: every part present, else sent back (three attempts in all)
export const Diagnose = observe({ watch: ["file:/diagnosis.md", "var:tries"] }, (d) => {
  const text = d.get("file:/diagnosis.md") as string | undefined;
  if (text === undefined) return undefined;
  const problems = diagnosisProblems(text);
  const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
  if (problems.length === 0) {
    const sev = /Severity:?\**:?\s*(SEV[123])/i.exec(text)![1].toUpperCase();
    return { event: "diagnosed", assign: { severity: sev, tries: 0 } };
  }
  if (tries >= MAX_TRIES) return { event: "checkFailed", assign: { tries } };
  return { event: "incomplete", facts: { reason: DIAGNOSIS_CHECK + problems.join(", ") + "." }, assign: { tries } };
});

// The engineer's choice; a rediagnose needs a reason and is allowed twice
export const Decide = observe({ watch: ["form:decide", "var:rediagnoses"] }, (d) => {
  const r = d.get("form:decide") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { escalationReason: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const done = (d.get("var:rediagnoses") as number | undefined) ?? 0;
  if (v.decision === "rediagnose") {
    const reason = String(v.reason ?? "").trim();
    if (!reason) return { event: "unclear", assign: { note: "Say why the diagnosis is wrong." } };
    if (done >= MAX_REDIAGNOSES)
      return { event: "noRoundsLeft", assign: { note: "No rediagnoses left: choose mitigate or false alarm." } };
    return {
      event: "rediagnose",
      facts: { reason },
      assign: { decision: v, rediagnoseReason: reason, rediagnoses: done + 1, tries: 0, note: "" },
    };
  }
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: v, note: "" } };
  return { event: "mitigate", assign: { decision: v, note: "" } };
});

export const RecordMitigation = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { escalationReason: DECLINED } };
  return r?.status === "answered"
    ? { event: "recorded", assign: { mitigation: String(r.answer?.value?.actions ?? "") } }
    : undefined;
});

export const ConfirmBy = observe({ watch: ["var:severity"] }, (d) => {
  const sev = d.get("var:severity") as string | undefined;
  if (sev === undefined) return undefined;
  return sev === "SEV1"
    ? { event: "sev1", assign: { confirmer: "incident commander" } }
    : { event: "sev2or3", assign: { confirmer: "engineer" } };
});

const confirm = (r: Request | undefined, by: string) => {
  if (r?.status === "declined") return { event: "declined", assign: { escalationReason: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "restored", assign: { confirmedBy: by } };
  const comment = String(v.comment ?? "").trim();
  return { event: "notRestored", facts: { reason: `The service is not back${comment ? `: ${comment}` : "."}` } };
};
export const CommanderConfirm = observe({ watch: ["form:commanderConfirm"] }, (d) =>
  confirm(d.get("form:commanderConfirm") as Request | undefined, "incident commander"),
);
export const EngineerConfirm = observe({ watch: ["form:engineerConfirm", "var:responder"] }, (d) =>
  confirm(
    d.get("form:engineerConfirm") as Request | undefined,
    ((r) => (r ? `${r.name} (${r.role})` : "engineer"))(d.get("var:responder") as { name?: string; role?: string } | undefined),
  ),
);

export const NeedsPostmortem = observe({ watch: ["var:severity"] }, (d) => {
  const sev = d.get("var:severity") as string | undefined;
  if (sev === undefined) return undefined;
  return sev === "SEV3"
    ? { event: "none", assign: { postmortemNeeded: false } }
    : { event: "postmortem", assign: { postmortemNeeded: true } };
});

export const Postmortem = observe({ watch: ["file:/postmortem.md", "var:pmTries"] }, (d) => {
  const text = d.get("file:/postmortem.md") as string | undefined;
  if (text === undefined) return undefined;
  const problems = postmortemProblems(text);
  const tries = ((d.get("var:pmTries") as number | undefined) ?? 0) + 1;
  if (problems.length === 0) return { event: "drafted", assign: { postmortemDrafted: true } };
  if (tries >= MAX_TRIES) return { event: "checkFailed", assign: { pmTries: tries } };
  return { event: "incomplete", facts: { reason: POSTMORTEM_CHECK + problems.join(", ") + "." }, assign: { pmTries: tries } };
});

export const Resolve = observe({ watch: ["var:postmortemState"] }, (d) =>
  d.get("var:postmortemState") ? "resolved" : undefined,
);
export const CloseFalseAlarm = observe({ watch: ["file:/incident.md"] }, (d) =>
  /Status: closed as a false alarm/.test((d.get("file:/incident.md") as string | undefined) ?? "") ? "falseAlarm" : undefined,
);
export const Escalate = observe({ watch: ["file:/incident.md"] }, (d) =>
  /Status: escalated/.test((d.get("file:/incident.md") as string | undefined) ?? "") ? "escalated" : undefined,
);
