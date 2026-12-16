// Handlers of the Incident process: forms for people's steps, and the two closing code states.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const who = (ctx: Ctx) => {
  const r = ctx.variables.responder ?? {};
  return `${r.name ?? "The responder"} (${r.role ?? "on-call"}, who acknowledged)`;
};
const alertLine = (ctx: Ctx) => `Alert: ${ctx.variables.alert ?? "(no text)"}`;

export function PagePrimary(ctx: Ctx) {
  ctx.form("ack", { message: `Incident page: acknowledge within 15 minutes. ${alertLine(ctx)}` });
}

export function PageBackup(ctx: Ctx) {
  ctx.form("backupAck", { message: `${ctx.variables.pageNote ?? "The on-call engineer did not acknowledge."} Acknowledge within 15 minutes. ${alertLine(ctx)}` });
}

export function Decide(ctx: Ctx) {
  const left = 2 - (ctx.variables.round ?? 0);
  const parts = [
    `${who(ctx)}: read the diagnosis (severity ${ctx.variables.severity}) and choose mitigate, false alarm, or rediagnose (say why; ${left} left).`,
  ];
  if (ctx.previousReason) parts.push(ctx.previousReason);
  ctx.form("decision", { message: parts.join(" "), display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" } });
}

export function Mitigate(ctx: Ctx) {
  const confirm = ctx.variables.severity === "SEV1"
    ? "Submitting records it; the incident commander then confirms the service is back (SEV1)."
    : "Submitting confirms the service is back.";
  const parts = [`${who(ctx)}: fix the service and record what you did. ${confirm}`];
  if (ctx.previousReason) parts.push(`Commander: ${ctx.previousReason}`);
  ctx.form("mitigation", { message: parts.join(" "), default: ctx.variables.mitigation });
}

export function Commander(ctx: Ctx) {
  ctx.form("restored", { message: `SEV1: confirm the service is back. ${who(ctx)} did: ${ctx.variables.mitigation?.notes ?? ""}` });
}

export async function Resolve(ctx: Ctx) {
  const postmortem = await ctx.files.exists("postmortem.md");
  const severity = ctx.variables.severity;
  const lines = [
    "# Incident resolved",
    "",
    `Severity: ${severity}`,
    `Responder: ${ctx.variables.responder?.name ?? ""} (${ctx.variables.responder?.role ?? ""})`,
    `Confirmed by: ${ctx.variables.confirmBy ?? ""}`,
    `Mitigation: ${ctx.variables.mitigation?.notes ?? ""}`,
    `Postmortem: ${postmortem ? "postmortem.md" : severity === "SEV3" ? "not needed (SEV3)" : "missing (the draft failed)"}`,
    "",
  ];
  await ctx.files.write("resolution.md", lines.join("\n"));
  ctx.variables.resolution = { severity, postmortem };
}

export async function Escalate(ctx: Ctx) {
  // The reason comes from the trigger that sent us here (a variable: previousReason is only given
  // to states visited before); after a failed or timed-out diagnosis there is none: a fixed message.
  const reason = ctx.variables.escalationReason ?? "The assistant could not diagnose the alert (it failed or timed out).";
  const lines = ["# Escalation", "", "To: engineering manager", `Reason: ${reason}`, alertLine(ctx), ""];
  await ctx.files.write("escalation.md", lines.join("\n"));
  ctx.variables.escalation = { to: "engineering manager", reason };
}
