// Incident's handlers: people's steps open their forms; Escalate writes what goes to the manager.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  files: { write(p: string, c: string): Promise<void> };
  form(id: string, o?: { message?: string; default?: unknown; display?: { kind: "file"; path: string; label?: string } }): unknown;
};
const who = (r: unknown) => (r === "backup" ? "backup engineer" : "on-call engineer");

export function PageOnCall(ctx: Ctx) {
  ctx.form("ackOnCall", { message: `Incident page: acknowledge within 15 minutes. Alert: ${ctx.variables.alert}` });
}
export function PageBackup(ctx: Ctx) {
  ctx.form("ackBackup", { message: `Incident page (the on-call engineer did not acknowledge): acknowledge within 15 minutes. Alert: ${ctx.variables.alert}` });
}
export function Decide(ctx: Ctx) {
  const left = 2 - Number(ctx.variables.rediagnoses ?? 0);
  ctx.form("decide", {
    message: `${ctx.variables.note ? ctx.variables.note + " " : ""}For the ${who(ctx.variables.responder)} who acknowledged: read the diagnosis and choose mitigate, false alarm, or rediagnose (say why; ${left} left).`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}
export function Mitigate(ctx: Ctx) {
  const m = ctx.variables.mitigation;
  ctx.form("mitigation", {
    message: `${ctx.previousReason || ctx.variables.note || "Record what you did, and confirm the service is back."} (for the ${who(ctx.variables.responder)} who acknowledged, ${ctx.variables.severity})`,
    default: m ? { actions: m.actions } : undefined,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}
export function Commander(ctx: Ctx) {
  ctx.form("restored", {
    message: `SEV1: confirm the service is back? The ${who(ctx.variables.responder)} recorded: ${ctx.variables.mitigation?.actions}`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}
export async function Escalate(ctx: Ctx) {
  await ctx.files.write(
    "escalation.md",
    `# Escalation to the engineering manager\n\n## Why\n\n${ctx.variables.why}\n\n## Alert\n\n${ctx.variables.alert}\n`,
  );
}
