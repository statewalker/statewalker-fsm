// Handlers of the Incident process: forms for people's steps, files for the ends.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

const minutes = (ctx: Ctx) => Math.round(((ctx.variables.ackWindowMs as number | undefined) ?? 15 * 60_000) / 60_000);
const who = (ctx: Ctx) => ctx.variables.responder?.name ?? "the engineer";

export function PagePrimary(ctx: Ctx) {
  ctx.form("ack", { message: `ALERT: ${ctx.variables.alert}\nAcknowledge within ${minutes(ctx)} minutes.` });
}
export function PageBackup(ctx: Ctx) {
  ctx.form("backupAck", {
    message: `ALERT (the on-call engineer did not acknowledge): ${ctx.variables.alert}\nAcknowledge within ${minutes(ctx)} minutes.`,
  });
}
export function Decide(ctx: Ctx) {
  const round = (ctx.variables.round as number | undefined) ?? 0;
  const left = 2 - round;
  const note = ctx.previousReason ? `\n${ctx.previousReason}` : "";
  ctx.form("decide", {
    message: `${who(ctx)} (who acknowledged): the diagnosis says ${ctx.variables.severity}. Mitigate, false alarm, or rediagnose (say why; ${left > 0 ? `${left} left` : "none left"}).${note}`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}
export function Record(ctx: Ctx) {
  const note = ctx.previousReason ? `\nNot confirmed: ${ctx.previousReason}` : "";
  ctx.form("mitigation", { message: `${who(ctx)}: record what you did.${note}` });
}
export function CommanderConfirm(ctx: Ctx) {
  ctx.form("commander", { message: `SEV1. ${who(ctx)} did:\n${ctx.variables.mitigation}\nIs the service back?` });
}
export function EngineerConfirm(ctx: Ctx) {
  ctx.form("confirm", { message: `${who(ctx)}: you did:\n${ctx.variables.mitigation}\nIs the service back?` });
}
export async function Resolved(ctx: Ctx) {
  const v = ctx.variables;
  const pm = await ctx.files.exists("postmortem.md");
  const needed = v.severity === "SEV1" || v.severity === "SEV2";
  const postmortem = !needed ? "not needed (SEV3)" : pm ? "postmortem.md" : "MISSING: the assistant could not draft it; write it by hand";
  await ctx.files.write(
    "resolution.md",
    `# Resolved\n\nSeverity: ${v.severity}\nEngineer: ${v.responder?.name} (${v.responder?.role})\nConfirmed by: ${v.confirmer}\nPostmortem: ${postmortem}\n\n## Mitigation\n\n${v.mitigation}\n`,
  );
}
export async function Escalate(ctx: Ctx) {
  const v = ctx.variables;
  const why = !v.responder
    ? "Neither the on-call nor the backup engineer acknowledged within the window."
    : !v.severity
      ? `The assistant could not diagnose the alert; ${v.responder.name} acknowledged.`
      : `${v.responder.name} (${v.responder.role}) did not go on with the incident (a step was declined).`;
  await ctx.files.write(
    "escalation.md",
    `# Escalated to the engineering manager\n\nAlert: ${v.alert}\nWhy: ${why}\n${v.severity ? `Severity: ${v.severity}\n` : ""}`,
  );
}
