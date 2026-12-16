// Handlers of the Onboarding process: the people's forms, the spawning of the three teams, and the
// code states (collect the confirmations, put the email in the outbox).
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function Request(ctx: Ctx) {
  ctx.form("request", { default: ctx.variables.request, message: ctx.variables.note || undefined });
}

export async function Prepare(ctx: Ctx) {
  const r = ctx.variables.request ?? {};
  const payroll: Record<string, unknown> = { name: r.name };
  if (String(r.contract ?? "").trim()) payroll.contract = String(r.contract).trim();
  const teams: [string, string, Record<string, unknown>][] = [
    ["it", "ItSetup", { name: r.name, laptop: r.laptop, workingDayMs: ctx.variables.workingDayMs }],
    ["facilities", "FacilitiesSetup", { name: r.name }],
    ["payroll", "PayrollSetup", payroll],
  ];
  // Back from an escalation: only the teams with no confirmation yet start again.
  for (const [key, process, parameters] of teams) {
    if (!(await ctx.shared.read(`confirmations/${key}.json`))) ctx.spawn(key, { process, parameters });
  }
  ctx.variables.pending = teams.map(([key]) => key);
  ctx.form("withdrawPrepare");
}

export function Escalate(ctx: Ctx) {
  const late = `The start date ${ctx.variables.startDate} is five working days away and a team has not confirmed. Move the start date or cancel the onboarding.`;
  ctx.form("escalate", { message: ctx.variables.note ? `${late} ${ctx.variables.note}` : late });
}

export async function Collect(ctx: Ctx) {
  const read = async (key: string) => {
    const s = await ctx.shared.read(`confirmations/${key}.json`);
    return s ? JSON.parse(s.content) : {};
  };
  const it = await read("it");
  const facilities = await read("facilities");
  const payroll = await read("payroll");
  ctx.variables.assetTag = it.assetTag;
  ctx.variables.laptopOrdered = it.laptop;
  ctx.variables.deskNumber = facilities.deskNumber;
  ctx.variables.contract = payroll.contract;
}

export function WriteWelcome(ctx: Ctx) {
  ctx.form("withdrawWelcome");
}

export function ReviewWelcome(ctx: Ctx) {
  const rounds = ctx.variables.rounds ?? 0;
  const left = `Rounds of changes left: ${2 - rounds} of 2 (after that the email goes as it stands).`;
  ctx.form("review", {
    display: { kind: "file", path: "welcome.md", label: "The welcome email" },
    message: ctx.variables.note ? `${ctx.variables.note} ${left}` : `Review the welcome email: approve it or ask for changes. ${left}`,
  });
  ctx.form("withdrawReview");
}

export function AwaitSend(ctx: Ctx) {
  ctx.form("withdrawSend");
}

export async function SendWelcome(ctx: Ctx) {
  const text = (await ctx.files.read("welcome.md")) ?? "";
  const r = ctx.variables.request ?? {};
  await ctx.files.write("outbox/welcome.md", `To: ${r.name} (new hire)\nSubject: Welcome to the ${r.team} team\n\n${text}`);
  if (ctx.variables.sentAsIs) {
    const why = ctx.variables.pendingChanges
      ? `after two review rounds. Changes not applied:\n\n${ctx.variables.pendingChanges}\n`
      : "because the review was declined.\n";
    await ctx.files.write("manager-notice.md", `People Operations sent the welcome email to ${r.name} as it stands, ${why}`);
  }
  ctx.variables.sent = "outbox/welcome.md";
}

export function AwaitDayOne(ctx: Ctx) {
  ctx.form("withdrawDayOne");
}

export function AssignBuddy(ctx: Ctx) {
  const r = ctx.variables.request ?? {};
  ctx.form("assignBuddy", { message: `No buddy was named for ${r.name}. Assign one from the ${r.team} team.` });
}

export function MeetBuddy(ctx: Ctx) {
  const r = ctx.variables.request ?? {};
  ctx.form("meet", { message: `${ctx.variables.buddy}, meet ${r.name} (${r.role}, ${r.team}) on day one, then confirm.` });
}

export function Survey(ctx: Ctx) {
  ctx.form("survey");
}

export function FollowUp(ctx: Ctx) {
  const s = ctx.variables.survey ?? {};
  ctx.form("followUp", { message: `The new hire rated the first week ${s.rating}/5 ("${s.comment}"). Hold a follow-up conversation, then confirm it was held.` });
}
