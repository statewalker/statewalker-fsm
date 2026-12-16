// Handlers of the Incident runbook: forms for people, and the escalation note.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const who = (ctx: Ctx) => {
  const a = ctx.variables.acknowledgedBy as { name?: string; role?: string } | undefined;
  return a ? `${a.name} (who acknowledged, as ${a.role === "backup" ? "backup" : "on-call"} engineer)` : "The engineer who acknowledged";
};

export function Page(ctx: Ctx) {
  ctx.form("ack", { message: `Incident alert: ${ctx.variables.alert}\nAcknowledge within 15 minutes.` });
}

export function PageBackup(ctx: Ctx) {
  ctx.form("backupAck", {
    message: `Incident alert: ${ctx.variables.alert}\nThe on-call engineer did not acknowledge. Acknowledge within 15 minutes.`,
  });
}

export function Decide(ctx: Ctx) {
  const left = Math.max(0, 3 - ((ctx.variables.round as number | undefined) ?? 1));
  const note = ctx.variables.note ? `\n${ctx.variables.note}` : "";
  ctx.form("decide", {
    message: `${who(ctx)}: read diagnosis.md (severity ${ctx.variables.severity}) and choose mitigate, false alarm, or rediagnose with a reason (rediagnoses left: ${left}).${note}`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export function RecordMitigation(ctx: Ctx) {
  const previous = ctx.variables.mitigation as string | undefined;
  const reason = ctx.previousReason ? `\n${ctx.previousReason}` : "";
  ctx.form("mitigation", {
    message: `${who(ctx)}: record what you did to mitigate.${reason}`,
    default: previous ? { actions: previous } : undefined,
  });
}

export function CommanderConfirm(ctx: Ctx) {
  ctx.form("commander", {
    message: `SEV1: the engineer did: ${ctx.variables.mitigation}\nIncident commander: is the service back?`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export function EngineerConfirm(ctx: Ctx) {
  ctx.form("engineerConfirm", {
    message: `${who(ctx)}: ${ctx.variables.severity}, you did: ${ctx.variables.mitigation}\nIs the service back?`,
  });
}

export async function Escalate(ctx: Ctx) {
  const why = (ctx.variables.why as string | undefined) ?? "The assistant could not diagnose the alert.";
  const text = [
    "# Escalation to the engineering manager",
    "",
    `Alert: ${ctx.variables.alert}`,
    "",
    `Why: ${why}`,
    "",
  ].join("\n");
  await ctx.files.write("escalation.md", text);
}
