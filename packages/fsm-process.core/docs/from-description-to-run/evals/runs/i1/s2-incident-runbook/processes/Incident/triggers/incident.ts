import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const DEFAULT_ACK_WINDOW_MS = 15 * 60 * 1000;

const ackTrigger = (formId: string, who: string) =>
  observe({ watch: [`form:${formId}`, "clock", "state:enteredAt", "var:ackWindowMs"] }, (d) => {
    const r = d.get(`form:${formId}`) as Request | undefined;
    if (r?.status === "answered" && r.answer?.value?.choice === "acknowledge") {
      return { event: "acknowledged", assign: { responder: who } };
    }
    const enteredAt = d.get("state:enteredAt") as number | undefined;
    if (enteredAt === undefined) return undefined;
    const windowMs = (d.get("var:ackWindowMs") as number | undefined) ?? DEFAULT_ACK_WINDOW_MS;
    return d.reached(enteredAt + windowMs) ? "ackExpired" : undefined;
  });

export const PagePrimary = ackTrigger("ackPrimary", "primary");
export const PageBackup = ackTrigger("ackBackup", "backup");

export const Escalate = observe({ watch: ["file:/escalation.md"] }, (d) =>
  d.get("file:/escalation.md") ? "escalated" : undefined,
);

export const Diagnose = observe({ watch: ["file:/diagnosis.md", "var:severity"] }, (d) => {
  const sev = d.get("var:severity") as string | undefined;
  return d.get("file:/diagnosis.md") && ["SEV1", "SEV2", "SEV3"].includes(sev ?? "") ? "diagnosed" : undefined;
});

export const Decide = observe({ watch: ["form:decision"] }, (d) => {
  const r = d.get("form:decision") as Request | undefined;
  if (r?.status !== "answered" || !r.answer?.value) return undefined;
  const { decision, reason } = r.answer.value as { decision: string; reason?: string };
  if (decision === "mitigate") return { event: "mitigate", assign: { decision } };
  if (decision === "falseAlarm") return { event: "falseAlarm", assign: { decision } };
  if (decision === "rediagnose") {
    const why = reason && reason.trim() ? reason : "(no reason given)";
    return { event: "rediagnose", assign: { decision, rediagnoseReason: why }, facts: { reason: why } };
  }
  return undefined;
});

export const CheckRediagnose = observe({ watch: ["state:visit"] }, (d) => {
  const visit = (d.get("state:visit") as number | undefined) ?? 1;
  return visit <= 2
    ? { event: "retryAllowed", assign: { rediagnosesLeft: 2 - visit } }
    : { event: "retriesExhausted", assign: { rediagnosesLeft: 0 } };
});

export const Mitigate = observe({ watch: ["form:mitigation"] }, (d) => {
  const r = d.get("form:mitigation") as Request | undefined;
  return r?.status === "answered" && r.answer?.value
    ? { event: "recorded", assign: { mitigation: r.answer.value } }
    : undefined;
});

export const CheckConfirmation = observe(
  { watch: ["file:/mitigation.md", "var:mitigation", "var:severity"] },
  (d) => {
    const m = d.get("var:mitigation") as { serviceRestored?: boolean } | undefined;
    const sev = d.get("var:severity") as string | undefined;
    if (!d.get("file:/mitigation.md") || !m || !sev) return undefined;
    if (sev === "SEV1") return "commanderNeeded";
    return m.serviceRestored
      ? "restored"
      : { event: "notRestored", facts: { reason: "The engineer did not confirm the service is back." } };
  },
);

export const CommanderConfirm = observe({ watch: ["form:commanderConfirm"] }, (d) => {
  const r = d.get("form:commanderConfirm") as Request | undefined;
  if (r?.status !== "answered" || !r.answer?.value) return undefined;
  const v = r.answer.value as { decision: string; comment?: string };
  if (v.decision === "approve") return { event: "restored", assign: { commanderConfirmation: v } };
  const why = v.comment ?? "The incident commander says the service is not back.";
  return { event: "notRestored", assign: { commanderConfirmation: v }, facts: { reason: why } };
});

export const CheckPostmortem = observe({ watch: ["var:severity"] }, (d) => {
  const sev = d.get("var:severity") as string | undefined;
  if (sev === "SEV1" || sev === "SEV2") return { event: "postmortemNeeded", assign: { postmortemRequired: true } };
  if (sev === "SEV3") return { event: "postmortemSkipped", assign: { postmortemRequired: false } };
  return undefined;
});

export const Postmortem = observe({ watch: ["file:/postmortem.md"] }, (d) =>
  d.get("file:/postmortem.md") ? "drafted" : undefined,
);

export const Resolve = observe({ watch: ["file:/resolution.md"] }, (d) =>
  d.get("file:/resolution.md") ? "resolved" : undefined,
);
