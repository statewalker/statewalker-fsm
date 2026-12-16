// Handlers of the Incident process: forms for people, files for the ends.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

const WHO: Record<string, string> = { oncall: "the on-call engineer", backup: "the backup engineer" };
const who = (ctx: Ctx) => WHO[ctx.variables.responder] ?? "the engineer";

export function Page(ctx: Ctx) {
  ctx.form("page", { message: `On-call engineer: an alert fired. Acknowledge within 15 minutes.\n\n${ctx.variables.alert}` });
}

export function PageBackup(ctx: Ctx) {
  ctx.form("backupPage", { message: `Backup engineer: the on-call engineer did not acknowledge this alert. Acknowledge within 15 minutes.\n\n${ctx.variables.alert}` });
}

export function Decide(ctx: Ctx) {
  const note = ctx.variables.decideNote ? `${ctx.variables.decideNote}\n\n` : "";
  ctx.form("decision", {
    message: `${note}For ${who(ctx)} (who acknowledged): the diagnosis says ${ctx.variables.sev}. Choose mitigate (you fix it now), falseAlarm (close the incident) or rediagnose (say why the diagnosis is wrong; at most twice).`,
    display: { kind: "file", path: "diagnosis.md", label: "The diagnosis" },
  });
}

export function Mitigate(ctx: Ctx) {
  const why = ctx.variables.mitigateNote || ctx.previousReason;
  ctx.form("mitigation", {
    message: `${why ? `${why}\n\n` : ""}For ${who(ctx)} (who acknowledged): record what you did to mitigate the incident.`,
    default: ctx.variables.mitigation ? { actions: ctx.variables.mitigation } : undefined,
    display: { kind: "file", path: "diagnosis.md", label: "The diagnosis" },
  });
}

export function CommanderConfirm(ctx: Ctx) {
  ctx.form("serviceBack", { message: `Incident commander: this SEV1 incident was mitigated as follows. Is the service back?\n\n${ctx.variables.mitigation}` });
}

export function EngineerConfirm(ctx: Ctx) {
  ctx.form("engineerBack", { message: `For ${who(ctx)} (who acknowledged): you recorded the mitigation below. Is the service back?\n\n${ctx.variables.mitigation}` });
}

export async function Resolve(ctx: Ctx) {
  const pm = ctx.variables.sev === "SEV3" ? "none (SEV3 needs no postmortem)" : "postmortem.md";
  await ctx.files.write("incident.md", `# Incident\n\nStatus: resolved\nSeverity: ${ctx.variables.sev}\nConfirmed back by: ${ctx.variables.confirmation?.by ?? "?"}\nPostmortem: ${pm}\n\n## Mitigation\n\n${ctx.variables.mitigation}\n`);
  ctx.variables.incidentStatus = "resolved";
}

export async function Close(ctx: Ctx) {
  await ctx.files.write("incident.md", `# Incident\n\nStatus: false alarm\nClosed by: ${who(ctx)}\n`);
  ctx.variables.incidentStatus = "falseAlarm";
}

export async function Escalate(ctx: Ctx) {
  const reason = ctx.variables.escalationReason ?? "The assistant could not diagnose the alert.";
  await ctx.files.write("incident.md", `# Incident\n\nStatus: escalated to the engineering manager\nReason: ${reason}\n\nThe runbook stops here.\n`);
  ctx.variables.incidentStatus = "escalated";
}
