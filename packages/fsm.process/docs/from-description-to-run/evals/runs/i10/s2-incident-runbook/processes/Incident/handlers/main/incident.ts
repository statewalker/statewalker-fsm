// Handlers of the Incident runbook: people's steps open their forms; Resolve and Escalate are code.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: {
    read(p: string): Promise<string | undefined>;
    write(p: string, c: string): Promise<void>;
    exists(p: string): Promise<boolean>;
  };
  form(
    id: string,
    overrides?: {
      message?: string;
      default?: Record<string, unknown>;
      display?: { kind: "file"; path: string; label?: string };
    },
  ): unknown;
};

const who = (r: string | undefined) => (r === "backup" ? "Backup engineer" : "On-call engineer");

export function PageOnCall(ctx: Ctx) {
  ctx.form("ackOnCall", { message: `Incident alert, acknowledge within 15 minutes:\n\n${ctx.variables.alert}` });
}

export function PageBackup(ctx: Ctx) {
  ctx.form("ackBackup", {
    message: `The on-call engineer did not acknowledge. Incident alert, acknowledge within 15 minutes:\n\n${ctx.variables.alert}`,
  });
}

export function Decide(ctx: Ctx) {
  const note = ctx.variables.decideNote ? `\n\n${ctx.variables.decideNote}` : "";
  ctx.form("decision", {
    message: `${who(ctx.variables.responder)} (who acknowledged): read the diagnosis and choose mitigate, false alarm, or rediagnose (say why).${note}`,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export function Mitigate(ctx: Ctx) {
  const note = ctx.variables.mitigateNote || ctx.previousReason || "";
  ctx.form("mitigation", {
    message: `${who(ctx.variables.responder)} (who acknowledged): fix the incident now, then record what you did.${note ? `\n\n${note}` : ""}`,
    default: ctx.variables.mitigation,
    display: { kind: "file", path: "diagnosis.md", label: "Diagnosis" },
  });
}

export function CommanderConfirm(ctx: Ctx) {
  ctx.form("commanderOk", {
    message: `SEV1. Incident commander: confirm the service is back.\n\nWhat the engineer did: ${ctx.variables.mitigation?.actions ?? ""}`,
  });
}

export function EngineerConfirm(ctx: Ctx) {
  ctx.form("engineerOk", {
    message: `${who(ctx.variables.responder)} (who acknowledged): confirm the service is back.\n\nWhat you did: ${ctx.variables.mitigation?.actions ?? ""}`,
  });
}

export async function Resolve(ctx: Ctx) {
  const severity = ctx.variables.severityLevel;
  const postmortem = severity === "SEV3" ? "notNeeded" : ctx.variables.postmortemOk ? "written" : "missing";
  ctx.variables.resolution = {
    severity,
    postmortem,
    confirmedBy: ctx.variables.confirmation?.by,
    ...(postmortem === "missing"
      ? { missing: ctx.variables.postmortemProblem ?? "The assistant could not draft the postmortem." }
      : {}),
  };
}

export async function Escalate(ctx: Ctx) {
  const reason =
    ctx.variables.escalationReason ?? "The assistant could not diagnose the alert (it failed or timed out).";
  const diagnosis = (await ctx.files.read("diagnosis.md")) ?? "";
  const text = [
    "# Incident escalated",
    "",
    "To: the engineering manager",
    "",
    `Reason: ${reason}`,
    "",
    "## Alert",
    "",
    String(ctx.variables.alert ?? ""),
    ...(diagnosis ? ["", "## Last diagnosis", "", diagnosis] : []),
    "",
  ].join("\n");
  await ctx.files.write("escalation.md", text);
}
