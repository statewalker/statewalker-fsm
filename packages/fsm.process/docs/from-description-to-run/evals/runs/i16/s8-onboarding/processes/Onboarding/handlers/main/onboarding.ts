// Onboarding's handlers: forms, the parallel spawn, gathering the confirmations, sending.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const TEAMS: Array<[string, string]> = [["it", "ItSetup"], ["facilities", "FacilitiesSetup"], ["payroll", "PayrollSetup"]];

export function Request(ctx: Ctx) {
  ctx.form("request", { default: ctx.variables.requestDraft, message: ctx.previousReason || ctx.variables.note || undefined });
  ctx.form("withdrawRequest");
}

// One child per team not yet confirmed, under a key per team and visit: after a moved start date only the missing ones start again.
export async function Setup(ctx: Ctx) {
  const v = ctx.variables;
  const r = v.request ?? {};
  const params: Record<string, Record<string, unknown>> = {
    it: { name: r.name, laptop: r.laptop, workingDayMs: v.workingDayMs },
    facilities: { name: r.name, team: r.team },
    payroll: { name: r.name, contractFile: v.contractFile ?? "" },
  };
  const pending: string[] = [];
  for (const [team, process] of TEAMS) {
    if (await ctx.shared.read(`confirmations/${team}.json`)) continue;
    const key = `${team}-r${ctx.visit}`;
    ctx.spawn(key, { process, parameters: params[team] });
    pending.push(key);
  }
  v.pending = pending;
  ctx.form("withdrawSetup");
}

export function Escalate(ctx: Ctx) {
  const missing: string[] = ctx.variables.missing ?? [];
  ctx.form("escalation", {
    message: `${missing.join(", ")} not confirmed for the start on ${ctx.variables.startDateText}. Move the start date (give the new date) or cancel the onboarding?${ctx.variables.note ? ` ${ctx.variables.note}` : ""}`,
  });
  ctx.form("withdrawEscalate");
}

export async function Gather(ctx: Ctx) {
  const read = async (team: string) => JSON.parse((await ctx.shared.read(`confirmations/${team}.json`))?.content ?? "{}");
  const [it, facilities, payroll] = [await read("it"), await read("facilities"), await read("payroll")];
  ctx.variables.confirmations = {
    assetTag: it.assetTag, laptop: it.laptop, accounts: it.accounts,
    deskNumber: facilities.deskNumber,
    payroll: payroll.registered ? "registered" : "", contractFile: payroll.contractFile,
  };
  ctx.variables.rounds = 0;
  ctx.variables.changes = "";
}

// An agent state's handler only opens the withdraw form beside the agent.
export function Draft(ctx: Ctx) {
  ctx.form("withdrawDraft");
}

export function Review(ctx: Ctx) {
  const rounds = Number(ctx.variables.rounds ?? 0);
  ctx.form("review", {
    message: `Approve the welcome email, or reject it with the changes you want (rounds of changes used: ${rounds} of 2).`,
    display: { kind: "file", path: "welcome-email.md", label: "Welcome email" },
  });
  ctx.form("withdrawReview");
}

export function SendWait(ctx: Ctx) {
  ctx.form("withdrawSend");
}

export async function Send(ctx: Ctx) {
  const v = ctx.variables;
  const text = (await ctx.files.read("welcome-email.md")) ?? "";
  await ctx.files.write("outbox/welcome-email.md", `To: ${v.request?.name} (new hire)\n\n${text}`);
  if (v.reviewStatus === "asIs" || v.reviewStatus === "declined") {
    const why = v.reviewStatus === "asIs"
      ? `after two rounds of changes, as it stood; your last notes were not applied: ${v.remainingChanges}`
      : "as it stood, since you declined to review it";
    await ctx.files.write("outbox/manager-notice.md", `To: the hiring manager\n\nThe welcome email for ${v.request?.name} went out ${why}.\n`);
  }
}

export function DayOneWait(ctx: Ctx) {
  ctx.form("withdrawDayOne");
}

export function AssignBuddy(ctx: Ctx) {
  ctx.form("buddy", { message: `Name a buddy from the ${ctx.variables.request?.team} team for ${ctx.variables.request?.name}.` });
}

export function Meet(ctx: Ctx) {
  ctx.form("meeting", { message: `${ctx.variables.buddy}: meet ${ctx.variables.request?.name} on day one, then approve to say you met.` });
}

export function Survey(ctx: Ctx) {
  ctx.form("survey");
}

export function FollowUp(ctx: Ctx) {
  const s = ctx.variables.survey ?? {};
  ctx.form("followUp", { message: `${ctx.variables.request?.name} rated the first week ${s.rating}/5: "${s.comment}". Hold a follow-up conversation, then approve to say it was held.` });
}
