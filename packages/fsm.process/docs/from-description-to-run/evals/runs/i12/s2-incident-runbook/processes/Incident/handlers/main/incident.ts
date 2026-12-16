type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(
    id: string,
    overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
};

const minutes = (ctx: Ctx) => Math.round(Number(ctx.variables.ackWindowMs ?? 900000) / 60000);

export function PageOnCall(ctx: Ctx) {
  ctx.form("ack", {
    message: `Incident alert: ${ctx.variables.alert}\nAcknowledge within ${minutes(ctx)} minutes (reject or decline if you cannot take it).`,
  });
}

export function PageBackup(ctx: Ctx) {
  ctx.form("backupAck", {
    message: `The on-call engineer did not acknowledge. Incident alert: ${ctx.variables.alert}\nAcknowledge within ${minutes(ctx)} minutes.`,
  });
}

export function Decide(ctx: Ctx) {
  const who = `${ctx.variables.responder} (who acknowledged)`;
  const note = ctx.variables.note ? `${ctx.variables.note}\n` : "";
  ctx.form("decision", {
    message: `${note}${who}: read the diagnosis and choose mitigate (fix it now), falseAlarm (close the incident) or rediagnose (say why it is wrong; ${2 - Number(ctx.variables.rediagnoses ?? 0)} left).`,
    display: { kind: "file", path: "diagnosis.md", label: "The diagnosis" },
  });
}

export function RecordMitigation(ctx: Ctx) {
  ctx.form("mitigation", {
    default: ctx.variables.mitigation,
    message: ctx.previousReason
      ? `The service is not confirmed back: ${ctx.previousReason}\n${ctx.variables.responder} (who acknowledged): record what you did.`
      : `${ctx.variables.responder} (who acknowledged): record what you did to mitigate the incident.`,
  });
}

export function CommanderConfirm(ctx: Ctx) {
  ctx.form("commander", {
    message: `SEV1: confirm the service is back. The engineer did: ${ctx.variables.mitigation?.actions}`,
  });
}

export function EngineerConfirm(ctx: Ctx) {
  ctx.form("engineer", {
    message: `${ctx.variables.responder} (who acknowledged), ${ctx.variables.severity}: confirm the service is back after: ${ctx.variables.mitigation?.actions}`,
  });
}

export async function Escalate(ctx: Ctx) {
  const diagnosis = (await ctx.files.read("diagnosis.md")) ?? "(no diagnosis yet)";
  const text = [
    "# Escalated to the engineering manager",
    "",
    `Reason: ${ctx.variables.escalationReason ?? "not given"}`,
    "",
    "## Alert",
    "",
    String(ctx.variables.alert ?? ""),
    "",
    "## Diagnosis",
    "",
    diagnosis,
    "",
  ].join("\n");
  await ctx.files.write("escalation.md", text);
}
