// Handlers of the Incident process: the people's forms and the three closing code states.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

const responderName = (ctx: Ctx) => {
  const r = ctx.variables.responder as { role?: string; name?: string } | undefined;
  return r ? `${r.name} (${r.role}, who acknowledged)` : "Engineer who acknowledged";
};

export function PageOnCall(ctx: Ctx) {
  ctx.form("ackOnCall", { message: `Alert: ${ctx.variables.alert}\nAcknowledge within 15 minutes to take the incident.` });
}
export function PageBackup(ctx: Ctx) {
  ctx.form("ackBackup", {
    message: `Alert: ${ctx.variables.alert}\nThe on-call engineer did not acknowledge. Acknowledge within 15 minutes to take the incident.`,
  });
}
export function Decide(ctx: Ctx) {
  const note = ctx.variables.note ? `${ctx.variables.note}\n` : "";
  ctx.form("decide", {
    message: `${note}${responderName(ctx)}: read the diagnosis and choose mitigate (you fix it now), false alarm (close the incident) or rediagnose (say why the diagnosis is wrong; ${2 - (ctx.variables.rediagnoses ?? 0)} left).`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}
export function RecordMitigation(ctx: Ctx) {
  ctx.form("mitigation", {
    message: `${ctx.previousReason ? `${ctx.previousReason}\n` : ""}${responderName(ctx)}: record what you did to mitigate the incident.`,
    default: ctx.variables.mitigation ? { actions: ctx.variables.mitigation } : undefined,
  });
}
export function CommanderConfirm(ctx: Ctx) {
  ctx.form("commanderConfirm", { message: `SEV1. The engineer did: ${ctx.variables.mitigation}\nIs the service back?` });
}
export function EngineerConfirm(ctx: Ctx) {
  ctx.form("engineerConfirm", { message: `${responderName(ctx)}: you did: ${ctx.variables.mitigation}\nIs the service back?` });
}

export async function Resolve(ctx: Ctx) {
  const v = ctx.variables;
  const state = v.severity === "SEV3" ? "not needed (SEV3)" : v.postmortemDrafted ? "drafted (postmortem.md)" : "not drafted";
  await ctx.files.write(
    "incident.md",
    `# Incident\n\nStatus: resolved\nSeverity: ${v.severity}\nAcknowledged by: ${v.responder?.name} (${v.responder?.role})\nMitigation: ${v.mitigation}\nConfirmed by: ${v.confirmedBy}\nPostmortem: ${state}\n\n## Alert\n\n${v.alert}\n`,
  );
  ctx.variables.postmortemState = state;
}
export async function CloseFalseAlarm(ctx: Ctx) {
  const v = ctx.variables;
  await ctx.files.write(
    "incident.md",
    `# Incident\n\nStatus: closed as a false alarm\nClosed by: ${v.responder?.name} (${v.responder?.role})\n\n## Alert\n\n${v.alert}\n`,
  );
}
export async function Escalate(ctx: Ctx) {
  const v = ctx.variables;
  await ctx.files.write(
    "incident.md",
    `# Incident\n\nStatus: escalated\nEscalated to: engineering manager\nReason: ${v.escalationReason ?? "unknown"}\n${v.responder ? `Acknowledged by: ${v.responder.name} (${v.responder.role})\n` : ""}\n## Alert\n\n${v.alert}\n`,
  );
}
