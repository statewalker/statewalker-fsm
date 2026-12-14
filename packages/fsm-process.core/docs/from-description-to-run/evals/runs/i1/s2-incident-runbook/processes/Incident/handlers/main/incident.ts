type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<{ content: string } | undefined>; write(p: string, c: string): Promise<string> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function PagePrimary(ctx: Ctx) {
  ctx.variables.pagedEngineer = "primary";
  ctx.form("ackPrimary", { message: `Alert: ${ctx.variables.alert}. Acknowledge the page.` });
}

export function PageBackup(ctx: Ctx) {
  ctx.variables.pagedEngineer = "backup";
  ctx.form("ackBackup", { message: `Alert (on-call did not acknowledge): ${ctx.variables.alert}. Acknowledge the page.` });
}

export async function Escalate(ctx: Ctx) {
  await ctx.files.write(
    "escalation.md",
    `# Escalation to the engineering manager\n\nAlert: ${ctx.variables.alert}\n\nNeither the on-call engineer nor the backup acknowledged the page in time. The runbook stops here.\n`,
  );
}

export function Decide(ctx: Ctx) {
  const left = ctx.variables.rediagnosesLeft;
  const message = left === 0
    ? "Read the diagnosis and decide (no rediagnosis left: at most two)"
    : "Read the diagnosis and decide";
  ctx.form("decision", { message, display: { kind: "file", path: "diagnosis.md", label: "The diagnosis" } });
}

export function Mitigate(ctx: Ctx) {
  const message = ctx.previousReason ? `Service not confirmed back: ${ctx.previousReason}. Record what you did.` : "Record what you did";
  ctx.form("mitigation", { message, display: { kind: "file", path: "diagnosis.md", label: "The diagnosis" } });
}

export async function CheckConfirmation(ctx: Ctx) {
  const m = ctx.variables.mitigation as { actions: string; serviceRestored: boolean };
  await ctx.files.write(
    "mitigation.md",
    `# Mitigation\n\nSeverity: ${ctx.variables.severity}\nResponder: ${ctx.variables.responder}\n\n## Actions\n\n${m.actions}\n\nEngineer confirms the service is back: ${m.serviceRestored ? "yes" : "no"}\n`,
  );
}

export function CommanderConfirm(ctx: Ctx) {
  ctx.form("commanderConfirm", { display: { kind: "file", path: "mitigation.md", label: "The mitigation notes" } });
}

export async function Resolve(ctx: Ctx) {
  await ctx.files.write(
    "resolution.md",
    `# Incident resolved\n\nAlert: ${ctx.variables.alert}\nSeverity: ${ctx.variables.severity}\nPostmortem: ${ctx.variables.postmortemRequired ? "postmortem.md" : "not required (SEV3)"}\n`,
  );
}
