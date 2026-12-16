// Triggers of the Incident runbook: one per leaf.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = {
  status: string;
  answer?: { action: string; value?: any; reason?: string };
};

const SEVERITIES = ["SEV1", "SEV2", "SEV3"];
const MAX_TRIES = 3;
const MAX_REDIAGNOSES = 2;

const norm = (v: unknown) => String(v ?? "").replace(/["'`*\s]/g, "").toUpperCase();
const flat = (t: string) => t.replace(/[`*_>#\s]/g, "");
/** The text under a `## <name>` heading, up to the next heading. */
function section(text: string, name: string): string {
  const lines = text.split(/\r?\n/);
  const i = lines.findIndex((l) => new RegExp(`^##\\s*${name}\\s*$`, "i").test(l.trim()));
  if (i < 0) return "";
  const body: string[] = [];
  for (const l of lines.slice(i + 1)) {
    if (/^#{1,6}\s/.test(l)) break;
    body.push(l);
  }
  return body.join("\n").trim();
}
function fileSeverity(text: string): string {
  const m = /^\s*\**\s*Severity\s*\**\s*:\s*\**\s*`?(SEV\s*[0-9?A-Z]*)/im.exec(text);
  return m ? norm(m[1]) : "";
}

// Page: acknowledged within the window, or expired; a decline (or a reject) is the one who did not act.
export const PageOnCall = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:ackOnCall"] },
  (d) => {
    const r = d.get("form:ackOnCall") as Request | undefined;
    if (r?.status === "declined") return "declined";
    if (r?.status === "answered") {
      return r.answer?.value?.decision === "approve"
        ? { event: "acknowledged", assign: { responder: "onCall", rediagnoses: 0, tries: 0 } }
        : "declined";
    }
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? 900000;
    return d.reached((d.get("state:enteredAt") as number) + window) ? "expired" : undefined;
  },
);

export const PageBackup = observe(
  { watch: ["clock", "state:enteredAt", "var:ackWindowMs", "form:ackBackup"] },
  (d) => {
    const r = d.get("form:ackBackup") as Request | undefined;
    if (r?.status === "declined" || (r?.status === "answered" && r.answer?.value?.decision !== "approve")) {
      return {
        event: "declined",
        assign: { escalationReason: "Neither the on-call engineer nor the backup acknowledged the page (the backup declined)." },
      };
    }
    if (r?.status === "answered") {
      return { event: "acknowledged", assign: { responder: "backup", rediagnoses: 0, tries: 0 } };
    }
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? 900000;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? {
          event: "expired",
          assign: { escalationReason: "Neither the on-call engineer nor the backup acknowledged the page within 15 minutes." },
        }
      : undefined;
  },
);

// Diagnose: severity in SEV1–SEV3 in the file and the variable alike, cause and services present,
// and after a rediagnose a diagnosis other than the one accepted before. Bounded: the 3rd failed check fails.
export const Diagnose = observe(
  { watch: ["file:/diagnosis.md", "var:severity", "var:tries", "var:lastDiagnosis", "var:rediagnoseReason"] },
  (d) => {
    const text = (d.get("file:/diagnosis.md") as string | undefined) ?? "";
    const sev = norm(d.get("var:severity"));
    const last = d.get("var:lastDiagnosis") as string | undefined;
    const problems: string[] = [];
    if (!text.trim()) problems.push("diagnosis.md is empty.");
    if (!SEVERITIES.includes(sev)) problems.push(`The variable severity is "${sev}", not one of SEV1, SEV2, SEV3.`);
    const fsev = fileSeverity(text);
    if (!SEVERITIES.includes(fsev)) problems.push("diagnosis.md has no line `Severity: SEV1|SEV2|SEV3`.");
    else if (fsev !== sev) problems.push(`diagnosis.md says ${fsev} but the variable severity says ${sev}.`);
    if (!section(text, "Probable cause")) problems.push("diagnosis.md has no `## Probable cause` section with text.");
    if (!section(text, "Affected services")) problems.push("diagnosis.md has no `## Affected services` section with text.");
    if (last !== undefined && flat(last) === flat(text)) {
      problems.push(
        `diagnosis.md is unchanged; the engineer said it is wrong: ${(d.get("var:rediagnoseReason") as string) ?? ""}`,
      );
    }
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    if (problems.length) {
      const reason = problems.join(" ");
      return tries >= MAX_TRIES
        ? {
            event: "checkFailed",
            assign: { tries, escalationReason: `The assistant could not produce a usable diagnosis: ${reason}` },
          }
        : { event: "unusable", facts: { reason }, assign: { tries } };
    }
    return { event: "diagnosed", assign: { severityLevel: sev, lastDiagnosis: text, tries: 0 } };
  },
);

// Decide: the enum picks the event; a rediagnose needs a reason and at most two are allowed.
export const Decide = observe({ watch: ["form:decision", "var:rediagnoses"] }, (d) => {
  const r = d.get("form:decision") as Request | undefined;
  if (r?.status === "declined") {
    return {
      event: "declined",
      assign: { escalationReason: `The engineer who acknowledged declined to decide: ${r.answer?.reason ?? "no reason given"}.` },
    };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: "mitigate", decideNote: "" } };
  if (v.decision === "falseAlarm") {
    return { event: "falseAlarm", assign: { decision: "falseAlarm", closure: "falseAlarm", decideNote: "" } };
  }
  const reason = String(v.reason ?? "").trim();
  if (!reason) return { event: "unclear", assign: { decideNote: "Say why the diagnosis is wrong." } };
  const n = (d.get("var:rediagnoses") as number | undefined) ?? 0;
  if (n >= MAX_REDIAGNOSES) {
    return {
      event: "limitReached",
      assign: { decideNote: "No rediagnoses left (at most two): choose mitigate or false alarm." },
    };
  }
  return {
    event: "rediagnose",
    facts: { reason: `The engineer says the diagnosis is wrong: ${reason}` },
    assign: { decision: "rediagnose", rediagnoseReason: reason, rediagnoses: n + 1, tries: 0, decideNote: "" },
  };
});

export const Mitigate = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined") {
    return {
      event: "declined",
      assign: { escalationReason: `The engineer declined to mitigate: ${r.answer?.reason ?? "no reason given"}.` },
    };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const actions = String(v.actions ?? "").trim();
  if (!actions) return { event: "unusable", assign: { mitigateNote: "Say what you did: the record is blank." } };
  return { event: "recorded", assign: { mitigation: { actions }, mitigateNote: "" } };
});

export const ConfirmBy = observe({ watch: ["var:severityLevel"] }, (d) => {
  const sev = d.get("var:severityLevel") as string | undefined;
  if (sev === "SEV1") return { event: "sev1", assign: { confirmRoute: "commander" } };
  if (sev === "SEV2" || sev === "SEV3") return { event: "other", assign: { confirmRoute: "engineer" } };
  return undefined;
});

export const CommanderConfirm = observe({ watch: ["form:commanderOk"] }, (d) => {
  const r = d.get("form:commanderOk") as Request | undefined;
  if (r?.status === "declined") {
    return {
      event: "notRestored",
      facts: { reason: "The incident commander did not confirm the service is back (declined)." },
      assign: { confirmation: { by: "incidentCommander", decision: "declined" } },
    };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") {
    return { event: "restored", assign: { confirmation: { by: "incidentCommander", decision: "approve" } } };
  }
  return {
    event: "notRestored",
    facts: { reason: `The incident commander says the service is not back: ${v.comment ?? "no comment"}` },
    assign: { confirmation: { by: "incidentCommander", decision: "reject", comment: v.comment ?? "" } },
  };
});

export const EngineerConfirm = observe({ watch: ["form:engineerOk"] }, (d) => {
  const r = d.get("form:engineerOk") as Request | undefined;
  if (r?.status === "declined") {
    return {
      event: "notRestored",
      facts: { reason: "The engineer did not confirm the service is back (declined)." },
      assign: { confirmation: { by: "engineer", decision: "declined" } },
    };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") {
    return { event: "restored", assign: { confirmation: { by: "engineer", decision: "approve" } } };
  }
  return {
    event: "notRestored",
    facts: { reason: `The engineer says the service is not back: ${v.comment ?? "no comment"}` },
    assign: { confirmation: { by: "engineer", decision: "reject", comment: v.comment ?? "" } },
  };
});

export const PostmortemNeeded = observe({ watch: ["var:severityLevel"] }, (d) => {
  const sev = d.get("var:severityLevel") as string | undefined;
  if (sev === "SEV1" || sev === "SEV2") return { event: "needed", assign: { postmortemRoute: "needed", pmTries: 0 } };
  if (sev === "SEV3") return { event: "notNeeded", assign: { postmortemRoute: "notNeeded" } };
  return undefined;
});

// Postmortem: its four sections and the severity; bounded, the 3rd failed check resolves without one.
export const Postmortem = observe(
  { watch: ["file:/postmortem.md", "var:pmTries", "var:severityLevel"] },
  (d) => {
    const text = (d.get("file:/postmortem.md") as string | undefined) ?? "";
    const sev = d.get("var:severityLevel") as string;
    const problems: string[] = [];
    for (const name of ["Summary", "Root cause", "Mitigation", "Follow-up actions"]) {
      if (!section(text, name)) problems.push(`postmortem.md has no \`## ${name}\` section with text.`);
    }
    if (!norm(text).includes(sev)) problems.push(`postmortem.md does not name the severity ${sev}.`);
    const tries = ((d.get("var:pmTries") as number | undefined) ?? 0) + 1;
    if (problems.length) {
      const reason = problems.join(" ");
      return tries >= MAX_TRIES
        ? { event: "checkFailed", assign: { pmTries: tries, postmortemProblem: reason } }
        : { event: "unusable", facts: { reason }, assign: { pmTries: tries } };
    }
    return { event: "drafted", assign: { postmortemOk: true } };
  },
);

export const Resolve = observe({ watch: ["var:resolution"] }, (d) =>
  d.get("var:resolution") ? "resolved" : undefined,
);

export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) =>
  d.get("file:/escalation.md") ? "escalated" : undefined,
);
