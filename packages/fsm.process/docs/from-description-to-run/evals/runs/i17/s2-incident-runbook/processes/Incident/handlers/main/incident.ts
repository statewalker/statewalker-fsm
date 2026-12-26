// Incident's handlers: people's steps open their forms; Escalate writes the file for the manager.
// Handlers run on every visit and after a reload: set values, never increment; write only through ctx.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  files: { write(p: string, c: string): Promise<void> };
  form(id: string, o?: { message?: string; default?: unknown; display?: { kind: "file"; path: string; label?: string } }): unknown;
};
const alert = (v: Record<string, any>) => String(v.alert ?? "").replace(/[.\s]+$/, "");
const name = (v: Record<string, any>) => (v.engineer === "backup" ? "backup engineer" : "on-call engineer");

export function PageOnCall(ctx: Ctx) {
  ctx.form("pageOnCall", { message: `Alert: ${alert(ctx.variables)}. Acknowledge within ${Math.round(Number(ctx.variables.ackWindowMs) / 60000)} minutes?` });
}
export function PageBackup(ctx: Ctx) {
  ctx.form("pageBackup", { message: `The on-call engineer did not acknowledge. Alert: ${alert(ctx.variables)}. Acknowledge within ${Math.round(Number(ctx.variables.ackWindowMs) / 60000)} minutes?` });
}
// The engineer who acknowledged judges the diagnosis: shown as a file; a refused or unusable answer shows why.
export function Decide(ctx: Ctx) {
  const base = `For the ${name(ctx.variables)} (severity ${ctx.variables.sev}): mitigate, falseAlarm, or rediagnose with why.`;
  // previousReason also returns the engineer's own rediagnose reason (the sender included): show only the check's refusal.
  const reason = ctx.previousReason && ctx.previousReason !== ctx.variables.rediagnoseReason ? ctx.previousReason : "";
  const why = reason || ctx.variables.note;
  ctx.form("decide", { message: why ? `${why} ${base}` : base, display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" } });
}
export function Mitigate(ctx: Ctx) {
  const back = ctx.previousReason ? `Not confirmed: ${ctx.previousReason} ` : "";
  ctx.form("mitigation", { message: `${back}For the ${name(ctx.variables)}: record what you did to mitigate.`, default: ctx.variables.mitigation ? { actions: ctx.variables.mitigation } : undefined });
}
export function CommanderConfirm(ctx: Ctx) {
  ctx.form("commanderConfirm", { message: `SEV1: confirm the service is back. Mitigation: ${ctx.variables.mitigation}`, display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" } });
}
export function EngineerConfirm(ctx: Ctx) {
  ctx.form("engineerConfirm", { message: `For the ${name(ctx.variables)}: confirm the service is back. Mitigation: ${ctx.variables.mitigation}` });
}
export async function Escalate(ctx: Ctx) {
  const why = ctx.variables.status === "unacknowledged" ? "Neither the on-call nor the backup engineer acknowledged the page within the window." : "The engineer or incident commander declined to go on with the runbook.";
  await ctx.files.write("escalation.md", `# Escalation to the engineering manager\n\nStatus: ${ctx.variables.status}\n\n${why}\n\n## Alert\n\n${ctx.variables.alert}\n`);
}
