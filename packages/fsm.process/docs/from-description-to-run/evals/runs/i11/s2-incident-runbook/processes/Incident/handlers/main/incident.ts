type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(
    id: string,
    overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
};

const minutes = (ctx: Ctx) => Math.round(((ctx.variables.ackWindowMs as number | undefined) ?? 900000) / 60000);
const lines = (...parts: Array<string | undefined>) => parts.filter((p) => p && p.trim()).join("\n\n");

export function PageOnCall(ctx: Ctx) {
  ctx.form("ackOnCall", {
    message: lines(`On-call engineer: acknowledge this alert within ${minutes(ctx)} minutes to take the incident.`, `Alert: ${ctx.variables.alert}`),
  });
}

export function PageBackup(ctx: Ctx) {
  ctx.form("ackBackup", {
    message: lines(
      `Backup engineer: the on-call engineer did not acknowledge. Acknowledge this alert within ${minutes(ctx)} minutes to take the incident.`,
      `Alert: ${ctx.variables.alert}`,
    ),
  });
}

export function Decide(ctx: Ctx) {
  ctx.form("decision", {
    message: lines(
      `The ${ctx.variables.responder} (who acknowledged): read the diagnosis and choose mitigate (you fix it now), false alarm (close the incident), or rediagnose (say why the diagnosis is wrong; at most twice, ${ctx.variables.rediagnoses ?? 0} used).`,
      ctx.variables.decideNote,
    ),
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export function RecordMitigation(ctx: Ctx) {
  ctx.form("mitigation", {
    message: lines(
      `The ${ctx.variables.responder} (who acknowledged): record what you did and confirm the service is back.`,
      ctx.variables.mitigationNote,
    ),
    default: ctx.variables.mitigation,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export function ConfirmByCommander(ctx: Ctx) {
  ctx.form("serviceBack", {
    message: lines(
      "Incident commander: this is a SEV1. Confirm the service is back.",
      `What the ${ctx.variables.responder} did: ${ctx.variables.mitigation?.actions ?? ""}`,
    ),
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export async function Escalate(ctx: Ctx) {
  const v = ctx.variables;
  const text = [
    "# Escalation",
    "",
    "Escalated to: the engineering manager",
    "",
    `Reason: ${v.escalationReason}`,
    "",
    `Paged: on-call engineer (${v.pageAnswer ?? "not paged"}), backup engineer (${v.backupAnswer ?? "not paged"})`,
    `Acknowledged by: ${v.responder ?? "nobody"}`,
    "",
    "## Alert",
    "",
    String(v.alert ?? ""),
    "",
  ].join("\n");
  if ((await ctx.files.read("escalation.md")) !== text) await ctx.files.write("escalation.md", text);
}
