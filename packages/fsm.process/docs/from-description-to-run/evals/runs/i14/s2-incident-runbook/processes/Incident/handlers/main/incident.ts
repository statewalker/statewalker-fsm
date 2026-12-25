type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

const by = (ctx: Ctx) => {
  const r = ctx.variables.responder;
  return r ? `${r.by} (${r.role === "onCall" ? "on-call" : "backup"}, who acknowledged)` : "the engineer who acknowledged";
};

export function PageOnCall(ctx: Ctx) {
  ctx.form("ackOnCall", { message: `Alert: ${ctx.variables.alert}\nYou are on call. Acknowledge within ${Math.round((ctx.variables.ackWindowMs ?? 900000) / 60000)} minutes.` });
}
export function PageBackup(ctx: Ctx) {
  ctx.form("ackBackup", { message: `Alert: ${ctx.variables.alert}\nThe on-call engineer did not acknowledge. You are the backup: acknowledge within ${Math.round((ctx.variables.ackWindowMs ?? 900000) / 60000)} minutes.` });
}
export async function Escalate(ctx: Ctx) {
  await ctx.files.write(
    "escalation.md",
    `# Escalated to the engineering manager\n\nAlert: ${ctx.variables.alert}\n\nWhy: ${ctx.variables.escalationReason ?? "unknown"}\n`,
  );
}
export function Decide(ctx: Ctx) {
  const note = ctx.variables.note;
  const message = `${by(ctx)}: read the diagnosis and choose mitigate, false alarm, or rediagnose (say why; at most two rediagnoses, ${ctx.variables.rediagnoses ?? 0} made).${note ? `\n${note}` : ""}`;
  ctx.form("decision", { message, display: { kind: "file", path: "diagnosis.md", label: "The diagnosis" } });
}
export function RecordMitigation(ctx: Ctx) {
  ctx.form("mitigation", {
    message: `${by(ctx)}: record what you did.${ctx.previousReason ? `\n${ctx.previousReason}` : ""}`,
    default: ctx.variables.mitigation,
  });
}
export function CommanderConfirm(ctx: Ctx) {
  ctx.form("commanderConfirm", { message: `SEV1. The engineer did: ${ctx.variables.mitigation?.actions}\nConfirm the service is back.` });
}
export function EngineerConfirm(ctx: Ctx) {
  ctx.form("engineerConfirm", { message: `${by(ctx)}: you did: ${ctx.variables.mitigation?.actions}\nConfirm the service is back (${ctx.variables.severity}).` });
}
