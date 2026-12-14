// Handlers of the Incident process: people's steps open their forms; code steps write their outputs.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

// process.json defaults are not applied to the instance's variables: fall back here.
const onCall = (ctx: Ctx) => ctx.variables.onCall ?? "on-call engineer";
const backup = (ctx: Ctx) => ctx.variables.backup ?? "backup engineer";

export function Primary(ctx: Ctx) {
  ctx.form("ack", { message: `${onCall(ctx)}: incident alert "${ctx.variables.alert}". Acknowledge that you are handling it.` });
}

export function Backup(ctx: Ctx) {
  ctx.form("backupAck", {
    message: `${backup(ctx)}: the on-call did not acknowledge incident alert "${ctx.variables.alert}". Acknowledge that you are handling it.`,
  });
}

export function Decide(ctx: Ctx) {
  const round = ctx.variables.round ?? 0;
  const display = { kind: "file" as const, path: "diagnosis.md", label: "The diagnosis" };
  if (round >= 2) {
    ctx.form("decideFinal", { message: `${ctx.variables.engineer}: the diagnosis (${ctx.variables.severity}) was redone twice. Mitigate or false alarm?`, display });
  } else {
    ctx.form("decide", { message: `${ctx.variables.engineer}: diagnosis says ${ctx.variables.severity}. Mitigate, false alarm, or rediagnose?`, display });
  }
}

export function Record(ctx: Ctx) {
  const again = ctx.previousReason ? ` The service was not confirmed back: ${ctx.previousReason}` : "";
  ctx.form("notes", { message: `${ctx.variables.engineer}: what did you do to mitigate the incident?${again}` });
}

export function Commander(ctx: Ctx) {
  ctx.form("confirm", { message: `SEV1. The engineer did: ${ctx.variables.mitigation} Is the service back?` });
}

export function SelfConfirm(ctx: Ctx) {
  ctx.form("selfConfirm", { message: `${ctx.variables.engineer}: you did: ${ctx.variables.mitigation} Is the service back?` });
}

export async function Resolve(ctx: Ctx) {
  const postmortem = await ctx.files.exists("postmortem.md");
  ctx.variables.resolution = {
    severity: ctx.variables.severity,
    confirmedBy: ctx.variables.confirmation?.by ?? null,
    postmortem: postmortem ? "postmortem.md" : ctx.variables.severity === "SEV3" ? "not needed" : "missing (drafting failed)",
  };
}

export async function Escalate(ctx: Ctx) {
  const why = ctx.variables.engineer
    ? `${ctx.variables.engineer} acknowledged, but the assistant could not diagnose the alert.`
    : "Neither the on-call nor the backup engineer acknowledged within the window.";
  const text = `# Escalation to the engineering manager\n\nAlert: ${ctx.variables.alert}\n\nWhy: ${why}\n`;
  if ((await ctx.files.read("escalation.md")) !== text) await ctx.files.write("escalation.md", text);
}
