// Handlers of the Incident runbook: the people's steps open their forms; Escalate writes the hand-off.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(
    id: string,
    o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
};

const who = (ctx: Ctx) => {
  const r = ctx.variables.responder as { role?: string; name?: string } | undefined;
  return r?.name ? `${r.name} (${r.role}, who acknowledged)` : "The engineer who acknowledged";
};
const minutes = (ctx: Ctx) => Math.round(((ctx.variables.ackWindowMs as number | undefined) ?? 15 * 60_000) / 60_000);

export function PageOnCall(ctx: Ctx) {
  ctx.form("ack", {
    message: `Alert: ${ctx.variables.alert}\nAcknowledge within ${minutes(ctx)} minutes (give your name).`,
  });
}

export function PageBackup(ctx: Ctx) {
  ctx.form("backupAck", {
    message: `The on-call engineer did not acknowledge. Alert: ${ctx.variables.alert}\nAcknowledge within ${minutes(ctx)} minutes (give your name).`,
  });
}

export function Decide(ctx: Ctx) {
  const lines = [
    `${who(ctx)}: read diagnosis.md (severity ${ctx.variables.severity ?? "unknown"}, round ${ctx.variables.round ?? 1} of 3) and choose:`,
    "mitigate (you fix it now), falseAlarm (close the incident), or rediagnose (say why the diagnosis is wrong).",
  ];
  if (ctx.previousReason) lines.push(`Note: ${ctx.previousReason}`);
  ctx.form("decision", { message: lines.join("\n"), display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" } });
}

export function RecordMitigation(ctx: Ctx) {
  const lines = [`${who(ctx)}: record what you did to mitigate.`];
  if (ctx.previousReason) lines.push(`Not confirmed back: ${ctx.previousReason}`);
  ctx.form("mitigation", {
    message: lines.join("\n"),
    default: ctx.variables.mitigation ? { notes: ctx.variables.mitigation } : undefined,
  });
}

export function CommanderConfirm(ctx: Ctx) {
  ctx.form("commander", {
    message: `SEV1. Incident commander: confirm the service is back.\nMitigation by ${who(ctx)}: ${ctx.variables.mitigation}`,
  });
}

export function EngineerConfirm(ctx: Ctx) {
  ctx.form("engineer", {
    message: `${ctx.variables.severity}. ${who(ctx)}: confirm the service is back.\nYour mitigation: ${ctx.variables.mitigation}`,
  });
}

export async function Escalate(ctx: Ctx) {
  const r = ctx.variables.responder as { role?: string; name?: string } | undefined;
  const text = [
    "# Escalation to the engineering manager",
    "",
    `Alert: ${ctx.variables.alert}`,
    `Reason: ${ctx.variables.escalationReason ?? "The runbook could not continue."}`,
    `Acknowledged by: ${r?.name ? `${r.name} (${r.role})` : "nobody"}`,
    "",
    "The runbook stops here; the engineering manager takes over.",
    "",
  ].join("\n");
  await ctx.files.write("escalation.md", text);
}
