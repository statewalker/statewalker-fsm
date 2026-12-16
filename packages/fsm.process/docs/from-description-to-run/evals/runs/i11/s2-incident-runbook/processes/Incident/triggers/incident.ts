import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const DEFAULT_WINDOW = 900000; // 15 minutes, the source's value
const MAX_TRIES = 3; // failed checks before an agent loop gives up
const MAX_REDIAGNOSES = 2; // "at most twice"

const flat = (s: string) => s.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();
// Body of a "## <name>" section (any heading level), as an object so the validator never reads it as an event.
function section(text: string, name: string): { body?: string } {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => new RegExp(`^#{1,6}\\s*${name}\\s*:?\\s*$`, "i").test(l.replace(/[*_`]/g, "")));
  if (start < 0) return {};
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^#{1,6}\s/.test(l));
  return { body: (end < 0 ? rest : rest.slice(0, end)).join("\n").trim() };
}
function severity(text: string): { sev?: string } {
  const m = /severity\W*\s*(SEV)\s*-?\s*([1-3])\b/i.exec(text.replace(/[*_`]/g, ""));
  return m ? { sev: `SEV${m[2]}` } : {};
}
function diagnosisProblems(text: string): string[] {
  const p: string[] = [];
  if (!severity(text).sev) p.push("diagnosis.md has no line 'Severity: SEV1', 'SEV2' or 'SEV3'");
  if (!section(text, "Probable cause").body) p.push("diagnosis.md has no non-empty '## Probable cause' section");
  if (!section(text, "Affected services").body) p.push("diagnosis.md has no non-empty '## Affected services' section");
  return p;
}
function postmortemProblems(text: string, sev: string | undefined): string[] {
  const p: string[] = [];
  const got = severity(text).sev;
  if (got !== sev) p.push(`postmortem.md must have the line 'Severity: ${sev}' (the diagnosis's severity)`);
  for (const name of ["Alert", "Cause", "Mitigation"])
    if (!section(text, name).body) p.push(`postmortem.md has no non-empty '## ${name}' section`);
  return p;
}

// Page the on-call engineer: acknowledged within the window, refused, or the window passed.
export const PageOnCall = observe(
  { watch: ["form:ackOnCall", "clock", "state:enteredAt", "var:ackWindowMs"] },
  (d) => {
    const r = d.get("form:ackOnCall") as Request | undefined;
    if (r?.status === "declined") return { event: "declined", assign: { pageAnswer: "declined" } };
    if (r?.status === "answered") {
      return r.answer?.value?.decision === "approve"
        ? { event: "acknowledged", assign: { responder: "on-call engineer", pageAnswer: "acknowledged", rediagnoses: 0, diagnoseTries: 0 } }
        : { event: "declined", assign: { pageAnswer: "rejected" } };
    }
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? DEFAULT_WINDOW;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? { event: "expired", assign: { pageAnswer: "expired" } }
      : undefined;
  },
);

export const PageBackup = observe(
  { watch: ["form:ackBackup", "clock", "state:enteredAt", "var:ackWindowMs"] },
  (d) => {
    const r = d.get("form:ackBackup") as Request | undefined;
    const why = { escalationReason: "Neither the on-call engineer nor the backup engineer acknowledged the page." };
    if (r?.status === "declined") return { event: "declined", assign: { backupAnswer: "declined", ...why } };
    if (r?.status === "answered") {
      return r.answer?.value?.decision === "approve"
        ? { event: "acknowledged", assign: { responder: "backup engineer", backupAnswer: "acknowledged", rediagnoses: 0, diagnoseTries: 0 } }
        : { event: "declined", assign: { backupAnswer: "rejected", ...why } };
    }
    const window = (d.get("var:ackWindowMs") as number | undefined) ?? DEFAULT_WINDOW;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? { event: "expired", assign: { backupAnswer: "expired", escalationReason: "Neither the on-call engineer nor the backup engineer acknowledged within 15 minutes." } }
      : undefined;
  },
);

// The agent's diagnosis: every part present, and a new text after a rediagnose. Bounded.
export const Diagnose = observe(
  { watch: ["file:/diagnosis.md", "var:lastDiagnosis", "var:diagnoseTries", "state:visit"] },
  (d) => {
    const text = d.get("file:/diagnosis.md") as string | undefined;
    if (!text) return undefined;
    const problems = diagnosisProblems(text);
    const last = d.get("var:lastDiagnosis") as string | undefined;
    if (last !== undefined && flat(last) === flat(text))
      problems.push("diagnosis.md is unchanged since the engineer said it is wrong");
    if (problems.length) {
      const tries = ((d.get("var:diagnoseTries") as number | undefined) ?? 0) + 1;
      return tries >= MAX_TRIES
        ? { event: "checkFailed", assign: { diagnoseTries: tries } }
        : { event: "retry", facts: { reason: problems.join("; ") }, assign: { diagnoseTries: tries } };
    }
    return { event: "diagnosed", assign: { sev: severity(text).sev, lastDiagnosis: text, diagnoseTries: 0 } };
  },
);

export const Decide = observe({ watch: ["form:decision", "var:rediagnoses"] }, (d) => {
  const r = d.get("form:decision") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { decision: "declined", escalationReason: "The engineer who acknowledged declined to decide on the diagnosis." } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "mitigate") return { event: "mitigate", assign: { decision: "mitigate", decideNote: "" } };
  if (v.decision === "falseAlarm") return { event: "falseAlarm", assign: { decision: "falseAlarm", closedAs: "falseAlarm", decideNote: "" } };
  const reason = String(v.reason ?? "").trim();
  if (!reason) return { event: "unclear", assign: { decideNote: "To rediagnose, say why the diagnosis is wrong." } };
  const n = (d.get("var:rediagnoses") as number | undefined) ?? 0;
  if (n >= MAX_REDIAGNOSES)
    return { event: "noRoundsLeft", assign: { decideNote: "The assistant already rediagnosed twice: choose mitigate or false alarm." } };
  return {
    event: "rediagnose",
    facts: { reason: `The engineer says the diagnosis is wrong: ${reason}` },
    assign: { decision: "rediagnose", rediagnoseReason: reason, rediagnoses: n + 1, diagnoseTries: 0, decideNote: "" },
  };
});

export const RecordMitigation = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { escalationReason: "The engineer who acknowledged declined to record the mitigation." } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (!String(v.actions ?? "").trim())
    return { event: "incomplete", assign: { mitigation: v, mitigationNote: "Say what you did." } };
  if (v.restored !== true)
    return { event: "incomplete", assign: { mitigation: v, mitigationNote: "Submit again once the service is back." } };
  return { event: "recorded", assign: { mitigation: v, mitigationNote: "" } };
});

export const SeverityRoute = observe({ watch: ["var:sev"] }, (d) =>
  d.get("var:sev") === "SEV1"
    ? { event: "commanderNeeded", assign: { confirmedBy: "incident commander" } }
    : { event: "selfConfirmed", assign: { confirmedBy: "engineer" } },
);

export const ConfirmByCommander = observe({ watch: ["form:serviceBack"] }, (d) => {
  const r = d.get("form:serviceBack") as Request | undefined;
  if (!r || (r.status !== "answered" && r.status !== "declined")) return undefined;
  const v = r.status === "answered" ? r.answer?.value : undefined;
  if (v?.decision === "approve") return { event: "confirmed", assign: { commanderAnswer: "approve" } };
  const comment = String(v?.comment ?? r.answer?.reason ?? "").trim();
  const note = `The incident commander did not confirm the service is back${comment ? `: ${comment}` : ""}. Record what you did since.`;
  return {
    event: "notBack",
    facts: { reason: note },
    assign: { commanderAnswer: r.status === "declined" ? "declined" : "reject", mitigationNote: note },
  };
});

export const Restored = observe({ watch: ["state:visit"] }, () => "restored");

export const PostmortemRoute = observe({ watch: ["var:sev"] }, (d) =>
  d.get("var:sev") === "SEV3"
    ? { event: "noPostmortem", assign: { postmortemStatus: "notNeeded" } }
    : { event: "postmortemNeeded", assign: { pmTries: 0 } },
);

export const Postmortem = observe({ watch: ["file:/postmortem.md", "var:sev", "var:pmTries", "state:visit"] }, (d) => {
  const text = d.get("file:/postmortem.md") as string | undefined;
  if (!text) return undefined;
  const problems = postmortemProblems(text, d.get("var:sev") as string | undefined);
  if (problems.length) {
    const tries = ((d.get("var:pmTries") as number | undefined) ?? 0) + 1;
    return tries >= MAX_TRIES
      ? { event: "checkFailed", assign: { pmTries: tries } }
      : { event: "retry", facts: { reason: problems.join("; ") }, assign: { pmTries: tries } };
  }
  return { event: "drafted", assign: { postmortemStatus: "drafted", pmTries: 0 } };
});

export const PostmortemMissing = observe({ watch: ["state:visit"] }, () => ({
  event: "missing",
  assign: { postmortemStatus: "missing" },
}));

export const Resolve = observe({ watch: ["state:visit"] }, () => "resolved");

export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) =>
  d.get("file:/escalation.md") ? "escalated" : undefined,
);
