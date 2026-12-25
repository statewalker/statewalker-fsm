import { observe } from "@statewalker/fsm.process/triggers";

type Request = {
  status: string;
  answer?: { action: string; value?: any; reason?: string };
  answeredBy?: { kind: string; id: string; name?: string } | "deadline";
};

const who = (r: Request | undefined) =>
  r?.answeredBy && r.answeredBy !== "deadline" ? (r.answeredBy.name ?? r.answeredBy.id) : "unknown";

const confirm = (r: Request | undefined, role: string, label: string) => {
  if (r?.status === "declined") return { event: "declined", assign: { escalationReason: `The ${label} declined to confirm the service is back.` } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "confirmed", assign: { confirmedBy: role } };
  const why = String(v.comment ?? "").trim() || "no reason given";
  return { event: "notBack", facts: { reason: `The ${label} says the service is not back: ${why}` } };
};

// Paging: an approved ack in time acknowledges; a refusal, a decline or the window passing does not.
export const PageOnCall = observe(
  { watch: ["form:ackOnCall", "clock", "state:enteredAt", "var:ackWindowMs"] },
  (d) => {
    const r = d.get("form:ackOnCall") as Request | undefined;
    if (r?.status === "answered" && r.answer?.value?.decision === "approve")
      return { event: "acknowledged", assign: { responder: { role: "onCall", by: who(r) } } };
    if (r?.status === "declined" || (r?.status === "answered" && r.answer?.value?.decision !== "approve"))
      return { event: "noAck", assign: { pageLog: "The on-call engineer did not acknowledge (refused)." } };
    const window = (d.get("var:ackWindowMs") as number) ?? 900000;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? { event: "noAck", assign: { pageLog: "The on-call engineer did not acknowledge in time." } }
      : undefined;
  },
);

export const PageBackup = observe(
  { watch: ["form:ackBackup", "clock", "state:enteredAt", "var:ackWindowMs", "var:pageLog"] },
  (d) => {
    const r = d.get("form:ackBackup") as Request | undefined;
    if (r?.status === "answered" && r.answer?.value?.decision === "approve")
      return { event: "acknowledged", assign: { responder: { role: "backup", by: who(r) } } };
    const first = (d.get("var:pageLog") as string | undefined) ?? "The on-call engineer did not acknowledge.";
    if (r?.status === "declined" || (r?.status === "answered" && r.answer?.value?.decision !== "approve"))
      return { event: "noAck", assign: { escalationReason: `${first} The backup engineer did not acknowledge (refused).` } };
    const window = (d.get("var:ackWindowMs") as number) ?? 900000;
    return d.reached((d.get("state:enteredAt") as number) + window)
      ? { event: "noAck", assign: { escalationReason: `${first} The backup engineer did not acknowledge in time.` } }
      : undefined;
  },
);

export const Acknowledged = observe({ watch: ["state:visit"] }, () => ({ event: "acknowledged", assign: { tries: 0 } }));

export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) =>
  d.get("file:/escalation.md") ? "escalated" : undefined,
);

// The check on the assistant's diagnosis: three facts, changed since the last attempt; bounded.
export const Diagnose = observe(
  { watch: ["file:/diagnosis.md", "var:tries", "var:seenDiagnosis", "state:visit"] },
  (d) => {
    const text = (d.get("file:/diagnosis.md") as string | undefined) ?? "";
    const tries = (d.get("var:tries") as number | undefined) ?? 0;
    const seen = d.get("var:seenDiagnosis") as string | undefined;
    const problems: string[] = [];
    const norm = (s: string) => s.replace(/\s+/g, " ").trim();
    if (seen !== undefined && norm(seen) === norm(text)) problems.push("diagnosis.md did not change since the previous attempt");
    if (!/^##\s*Probable cause\s*$/im.test(text)) problems.push("diagnosis.md has no '## Probable cause' section");
    if (!/^##\s*Affected services\s*$/im.test(text)) problems.push("diagnosis.md has no '## Affected services' section");
    const sev = /^\**Severity:?\**\s*:?\s*\**(SEV[123])\b/im.exec(text)?.[1]?.toUpperCase();
    if (!sev) problems.push("diagnosis.md has no line 'Severity: SEV1', 'Severity: SEV2' or 'Severity: SEV3'");
    if (problems.length === 0) return { event: "diagnosed", assign: { severity: sev, seenDiagnosis: text, tries: 0 } };
    if (tries + 1 >= 3) return { event: "checkFailed", assign: { tries: tries + 1, seenDiagnosis: text } };
    return { event: "retry", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { tries: tries + 1, seenDiagnosis: text } };
  },
);

// The engineer's choice; rediagnose needs a reason and is allowed at most twice.
export const Decide = observe({ watch: ["form:decision", "var:rediagnoses"] }, (d) => {
  const r = d.get("form:decision") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { escalationReason: "The engineer who acknowledged declined to decide on the diagnosis." } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const n = (d.get("var:rediagnoses") as number | undefined) ?? 0;
  if (v.decision === "rediagnose") {
    const reason = String(v.reason ?? "").trim();
    if (!reason) return { event: "unclear", assign: { decision: v, note: "Say why the diagnosis is wrong to ask for a rediagnosis." } };
    if (n >= 2) return { event: "limit", assign: { decision: v, note: "No rediagnosis left (two were made): choose mitigate or false alarm." } };
    return {
      event: "rediagnose",
      facts: { reason: `The engineer says the diagnosis is wrong: ${reason}` },
      assign: { decision: v, rediagnoseReason: reason, rediagnoses: n + 1, note: "", tries: 0 },
    };
  }
  return { event: v.decision === "mitigate" ? "mitigate" : "falseAlarm", assign: { decision: v, note: "" } };
});

export const RecordMitigation = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { escalationReason: "The engineer declined to record the mitigation." } };
  return r?.status === "answered" ? { event: "recorded", assign: { mitigation: r.answer?.value } } : undefined;
});

export const ByConfirmer = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (s === undefined) return undefined;
  return s === "SEV1" ? { event: "sev1", assign: { confirmer: "incidentCommander" } } : { event: "sev2or3", assign: { confirmer: "engineer" } };
});

export const CommanderConfirm = observe({ watch: ["form:commanderConfirm"] }, (d) => {
  const out = confirm(d.get("form:commanderConfirm") as Request | undefined, "incidentCommander", "incident commander");
  if (!out) return undefined;
  if (out.event === "confirmed") return { event: "confirmed", assign: out.assign };
  if (out.event === "declined") return { event: "declined", assign: out.assign };
  return { event: "notBack", facts: out.facts };
});

export const EngineerConfirm = observe({ watch: ["form:engineerConfirm"] }, (d) => {
  const out = confirm(d.get("form:engineerConfirm") as Request | undefined, "engineer", "engineer");
  if (!out) return undefined;
  if (out.event === "confirmed") return { event: "confirmed", assign: out.assign };
  if (out.event === "declined") return { event: "declined", assign: out.assign };
  return { event: "notBack", facts: out.facts };
});

export const Restored = observe({ watch: ["state:visit"] }, () => "restored");

export const NeedsPostmortem = observe({ watch: ["var:severity"] }, (d) => {
  const s = d.get("var:severity") as string | undefined;
  if (s === undefined) return undefined;
  return s === "SEV3"
    ? { event: "notNeeded", assign: { postmortemStatus: "not needed (SEV3)" } }
    : { event: "needed", assign: { pmTries: 0 } };
});

export const Postmortem = observe(
  { watch: ["file:/postmortem.md", "var:pmTries", "var:seenPostmortem"] },
  (d) => {
    const text = (d.get("file:/postmortem.md") as string | undefined) ?? "";
    const tries = (d.get("var:pmTries") as number | undefined) ?? 0;
    const seen = d.get("var:seenPostmortem") as string | undefined;
    const problems: string[] = [];
    if (seen !== undefined && seen.trim() === text.trim()) problems.push("postmortem.md did not change since the previous draft");
    for (const h of ["Alert", "Diagnosis", "Mitigation"])
      if (!new RegExp(`^##\\s*${h}\\s*$`, "im").test(text)) problems.push(`postmortem.md has no '## ${h}' section`);
    if (problems.length === 0) return { event: "drafted", assign: { postmortemStatus: "drafted", seenPostmortem: text } };
    if (tries + 1 >= 3)
      return { event: "checkFailed", assign: { pmTries: tries + 1, seenPostmortem: text, postmortemStatus: `not drafted: ${problems.join("; ")}` } };
    return { event: "retry", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { pmTries: tries + 1, seenPostmortem: text } };
  },
);

export const Resolved = observe({ watch: ["var:postmortemStatus"] }, (d) =>
  d.get("var:postmortemStatus")
    ? "resolved"
    : { event: "resolved", assign: { postmortemStatus: "not drafted: the assistant failed or timed out" } },
);
