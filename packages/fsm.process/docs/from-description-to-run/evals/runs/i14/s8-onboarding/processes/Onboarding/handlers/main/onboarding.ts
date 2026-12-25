// Onboarding's handlers: forms for people's steps, the spawns of the three teams, and code steps.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function Request(ctx: Ctx) {
  ctx.form("request", {
    default: ctx.variables.request,
    message: ctx.previousReason ? `People Ops returned the request. ${ctx.previousReason} Complete it.` : undefined,
  });
}

export async function Prepare(ctx: Ctx) {
  const req = ctx.variables.request ?? {};
  const contractFile = String(req.contractFile ?? "").trim();
  const kids: [string, string, Record<string, unknown>][] = [
    ["it", "ItSetup", { name: req.name, laptop: req.laptop, workingDayMs: ctx.variables.workingDayMs }],
    ["facilities", "FacilitiesSetup", { name: req.name, team: req.team }],
    ["payroll", "PayrollSetup", contractFile ? { name: req.name, contractFile } : { name: req.name }],
  ];
  const keys: string[] = [];
  for (const [team, process, parameters] of kids) {
    const done = await ctx.shared.read(`teams/${team}.json`);
    let confirmed = false;
    try {
      confirmed = done ? JSON.parse(done.content).status === "confirmed" : false;
    } catch {
      confirmed = false;
    }
    if (confirmed) continue; // a team confirmed in an earlier round is not asked again
    const key = `${team}-r${ctx.visit}`;
    ctx.spawn(key, { process, parameters });
    keys.push(key);
  }
  ctx.variables.spawned = keys;
  ctx.form("withdrawPrepare");
}

export function Escalate(ctx: Ctx) {
  const { notConfirmed = [], startDate, note } = ctx.variables;
  ctx.form("escalation", {
    message: `${note ? `${note} ` : ""}Not confirmed five working days before the start date ${startDate}: ${notConfirmed.join(", ")}. Move the start date (the onboarding continues with the new date) or cancel the onboarding.`,
  });
  ctx.form("withdrawEscalate");
}

export function WriteWelcome(ctx: Ctx) {
  ctx.form("withdrawWriteWelcome");
}

export function ReviewWelcome(ctx: Ctx) {
  const left = 2 - (ctx.variables.rounds ?? 0);
  ctx.form("review", {
    display: { kind: "file", path: "welcome.md", label: "The welcome email" },
    message: `${ctx.variables.note ? `${ctx.variables.note} ` : ""}Approve the welcome email or ask for changes (${left > 0 ? `${left} round${left > 1 ? "s" : ""} of changes left` : "no rounds of changes left: it goes out as it stands"}).`,
  });
  ctx.form("withdrawReviewWelcome");
}

export async function TellManager(ctx: Ctx) {
  const { reviewAnswer, remainingChanges } = ctx.variables;
  const body =
    reviewAnswer === "declined"
      ? "You declined to review the welcome email, so People Ops sends it as it stands.\n"
      : `Two rounds of changes are used, so People Ops sends the welcome email as it stands.\n\nChanges not made:\n\n${remainingChanges}\n`;
  await ctx.files.write("manager-notice.md", `# The welcome email goes out as it stands\n\n${body}`);
}

export function AwaitSend(ctx: Ctx) {
  ctx.form("withdrawAwaitSend");
}

export async function SendWelcome(ctx: Ctx) {
  const text = (await ctx.files.read("welcome.md")) ?? "";
  await ctx.files.write("outbox/welcome.md", text);
}

export function AwaitStart(ctx: Ctx) {
  ctx.form("withdrawAwaitStart");
}

export function AssignBuddy(ctx: Ctx) {
  ctx.form("buddy", { message: `No buddy was named: assign one from the ${ctx.variables.request?.team} team for ${ctx.variables.request?.name}.` });
}

export function MeetBuddy(ctx: Ctx) {
  ctx.form("meeting", { message: `${ctx.variables.buddy}: meet ${ctx.variables.request?.name} on their first day, then confirm.` });
}

export function Survey(ctx: Ctx) {
  ctx.form("survey");
}

export function FollowUp(ctx: Ctx) {
  ctx.form("followUp", {
    message: `${ctx.variables.request?.name} rated the first week ${ctx.variables.survey?.rating} ("${ctx.variables.survey?.comment}"): hold a follow-up conversation and record it.`,
  });
}
