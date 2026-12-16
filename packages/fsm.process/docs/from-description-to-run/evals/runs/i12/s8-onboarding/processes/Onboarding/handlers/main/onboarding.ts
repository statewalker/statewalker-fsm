// The Onboarding process's handlers: the people's forms, the three teams spawned at once, the
// withdraw forms of the waiting steps, and the sending of the welcome email (an outbox file).
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function Request(ctx: Ctx) {
  const note = ctx.variables.requestNote;
  ctx.form("request", {
    default: ctx.variables.request,
    message: note ? `People Ops returned the request. ${note} Complete it.` : undefined,
  });
}

export function Prepare(ctx: Ctx) {
  const req = ctx.variables.request ?? {};
  const contract = String(req.contractFile ?? "").trim();
  ctx.spawn("it", { process: "It", parameters: { name: req.name, laptop: req.laptop, dayMs: ctx.variables.dayMs } });
  ctx.spawn("facilities", { process: "Facilities", parameters: { name: req.name } });
  ctx.spawn("payroll", { process: "Payroll", parameters: contract ? { name: req.name, contractFile: contract } : { name: req.name } });
  ctx.variables.pending = ["it", "facilities", "payroll"];
  ctx.form("withdrawPrep", { message: `Withdraw the offer to ${req.name} (cancels the onboarding)?` });
}

export function Escalate(ctx: Ctx) {
  const late = (ctx.variables.unconfirmed ?? []).join(", ");
  const note = ctx.variables.escalationNote;
  ctx.form("escalation", {
    message: `Not confirmed five working days before the start date: ${late}. Move the start date or cancel the onboarding.${note ? ` ${note}` : ""}`,
  });
}

export function Review(ctx: Ctx) {
  const note = ctx.variables.reviewNote;
  ctx.form("review", {
    message: note ? `Review the welcome email. ${note}` : undefined,
    display: { kind: "file", path: "welcome.md", label: "The welcome email" },
  });
}

export function AwaitSend(ctx: Ctx) {
  ctx.form("withdrawSend", { message: `Withdraw the offer to ${ctx.variables.request?.name} (cancels the onboarding)?` });
}

export async function Send(ctx: Ctx) {
  const text = (await ctx.files.read("welcome.md")) ?? "";
  await ctx.files.write("outbox/welcome.md", text);
  if (ctx.variables.sentAsIs) {
    const asked = ctx.variables.review?.changes ?? "";
    await ctx.files.write(
      "manager-notice.md",
      `The welcome email to ${ctx.variables.request?.name} was sent as it stands: two rounds of changes were already made.\n\nNot applied: ${asked}\n`,
    );
  }
  ctx.variables.welcomeSent = true;
}

export function AwaitStart(ctx: Ctx) {
  ctx.form("withdrawStart", { message: `Withdraw the offer to ${ctx.variables.request?.name} (cancels the onboarding)?` });
}

export function AssignBuddy(ctx: Ctx) {
  ctx.form("buddy", { message: `No buddy was named for ${ctx.variables.request?.name}: assign one from the ${ctx.variables.request?.team} team.` });
}

export function MeetBuddy(ctx: Ctx) {
  ctx.form("meeting", { message: `${ctx.variables.buddy}: meet ${ctx.variables.request?.name} on day one. Approve once you have met.` });
}

export function Survey(ctx: Ctx) {
  const note = ctx.variables.surveyNote;
  ctx.form("survey", { message: note ? `How was your first week? ${note}` : undefined });
}

export function HoldFollowup(ctx: Ctx) {
  const s = ctx.variables.survey ?? {};
  ctx.form("followup", { message: `${ctx.variables.request?.name} rated the first week ${s.rating} ("${s.comment ?? ""}"): hold a follow-up conversation and record when.` });
}
