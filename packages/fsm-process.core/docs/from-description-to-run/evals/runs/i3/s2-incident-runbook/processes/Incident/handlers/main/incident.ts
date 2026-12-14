// Incident handlers: open the forms, and the code states (Escalate, Resolve).
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const MAX_REDIAGNOSES = 2;
const short = (s: unknown) => String(s ?? "").slice(0, 200);

export function PageOnCall(ctx: Ctx) {
  const who = ctx.variables.oncall ? `${ctx.variables.oncall}, you are on call` : "On-call engineer";
  ctx.form("ack", { message: `${who}: acknowledge within the window to own this incident. Alert: ${short(ctx.variables.alert)}` });
}

export function PageBackup(ctx: Ctx) {
  const who = ctx.variables.backup ? `${ctx.variables.backup} (backup)` : "Backup engineer";
  ctx.form("ackBackup", { message: `${who}: the on-call did not acknowledge. Acknowledge to own this incident. Alert: ${short(ctx.variables.alert)}` });
}

export async function Escalate(ctx: Ctx) {
  const reason = ctx.variables.responder
    ? `The assistant could not diagnose the alert (${ctx.previousReason ?? "agent failed"}); ${ctx.variables.responder.name} acknowledged.`
    : "Neither the on-call nor the backup engineer acknowledged the page in time.";
  await ctx.files.write("escalation.md", `# Escalated to the engineering manager\n\n${reason}\n\n## Alert\n\n${ctx.variables.alert ?? ""}\n`);
  ctx.variables.escalation = reason;
}

export function Decide(ctx: Ctx) {
  const round = ctx.variables.round ?? 0;
  const id = round >= MAX_REDIAGNOSES ? "decideLast" : "decide";
  ctx.form(id, {
    message: `Diagnosis (${ctx.variables.severity}, round ${round}): mitigate, false alarm${round < MAX_REDIAGNOSES ? ", or rediagnose with a reason" : ""}.`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export function Mitigate(ctx: Ctx) {
  const again = ctx.previousReason ? ` Not confirmed yet: ${ctx.previousReason}` : "";
  ctx.form("actions", { message: `Fix it now, then record what you did.${again}`, display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" } });
}

export function CommanderConfirm(ctx: Ctx) {
  ctx.form("serviceBack", { message: `SEV1 — incident commander: is the service back? Engineer did: ${short(ctx.variables.mitigation?.actions)}` });
}

export function EngineerConfirm(ctx: Ctx) {
  ctx.form("ownConfirm", { message: `${ctx.variables.severity}: confirm the service is back. You did: ${short(ctx.variables.mitigation?.actions)}` });
}

export async function Resolve(ctx: Ctx) {
  const postmortem = await ctx.files.exists("postmortem.md");
  ctx.variables.resolution = { severity: ctx.variables.severity, postmortem, postmortemNeeded: ctx.variables.postmortemNeeded ?? false };
}
