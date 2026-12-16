// Handlers of the Incident runbook: the people's forms and the escalation note.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

const who = (ctx: Ctx) =>
  ctx.variables.responder === "backup" ? "Backup engineer (who acknowledged)" : "On-call engineer (who acknowledged)";

export function Page(ctx: Ctx) {
  ctx.form("ack", { message: `Alert: ${ctx.variables.alert}\nAcknowledge within 15 minutes to take the incident.` });
}

export function PageBackup(ctx: Ctx) {
  ctx.form("backupAck", {
    message: `The on-call engineer did not acknowledge. Alert: ${ctx.variables.alert}\nAcknowledge within 15 minutes to take the incident.`,
  });
}

export function Decide(ctx: Ctx) {
  const note = ctx.variables.decideNote ? `\n${ctx.variables.decideNote}` : "";
  ctx.form("decision", {
    message: `${who(ctx)}: read diagnosis.md and choose mitigate, false alarm, or rediagnose (say why).${note}`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export function Record(ctx: Ctx) {
  const note = ctx.variables.recordNote ? `\n${ctx.variables.recordNote}` : "";
  ctx.form("mitigation", {
    message: `${who(ctx)}: record what you did, and tick confirmed when the service is back.${note}`,
    default: ctx.variables.mitigation,
  });
}

export function Commander(ctx: Ctx) {
  ctx.form("restored", {
    message: `SEV1: confirm the service is back. The engineer's notes: ${ctx.variables.mitigation?.notes ?? ""}`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export async function Escalate(ctx: Ctx) {
  const reason: string =
    ctx.variables.escalationReason ?? "The assistant could not diagnose the alert (the diagnosis step failed).";
  const text = `# Escalated to the engineering manager\n\nAlert: ${ctx.variables.alert}\n\nReason: ${reason}\n\nThe runbook stops here.\n`;
  if ((await ctx.files.read("escalation.md")) !== text) await ctx.files.write("escalation.md", text);
  ctx.variables.escalation = reason;
}
