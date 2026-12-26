// Onboarding's handlers: people's steps open their forms, Teams spawns one child per team, Send writes the outbox.
// Handlers run on every visit and after a reload: set values, never increment; write only through ctx.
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

const TEAMS: [string, string][] = [["it", "ItSetup"], ["facilities", "Facilities"], ["payroll", "Payroll"]];
const who = (ctx: Ctx) => {
  const r = ctx.variables.request ?? {};
  return r.name ? `${r.name} (${r.role}, ${r.team})` : "the new hire";
};

// Re-opened pre-filled with the last answer; the message names what People Ops found missing.
export function Request(ctx: Ctx) {
  const last = ctx.variables.lastRequest;
  ctx.form("request", { message: ctx.variables.note || undefined, default: last });
  ctx.form("withdrawRequest");
}

// One child per team not yet confirmed, under a key per team and round (the visit); a moved date starts
// again only the teams with no result in the shared data.
export async function Teams(ctx: Ctx) {
  const r = ctx.variables.request ?? {};
  const keys: string[] = [];
  for (const [team, process] of TEAMS) {
    if (await ctx.shared.read(`teams/${team}.json`)) continue;
    const key = `${team}-r${ctx.visit}`;
    keys.push(key);
    const parameters: Record<string, unknown> =
      team === "it" ? { name: r.name, team: r.team, laptop: r.laptop, workingDayMs: ctx.variables.workingDayMs }
      : team === "facilities" ? { name: r.name, team: r.team }
      : { name: r.name, ...(r.contractFile ? { contractFile: r.contractFile } : {}) };
    ctx.spawn(key, { process, parameters });
  }
  ctx.variables.pending = keys;
  ctx.form("withdrawTeams");
}

export function Escalate(ctx: Ctx) {
  const missing: string[] = ctx.variables.missing ?? [];
  const note = ctx.variables.note ? ` ${ctx.variables.note}` : "";
  ctx.form("escalation", {
    message: `Onboarding of ${who(ctx)}, starting ${ctx.variables.startDate}: ${missing.join(", ")} ${ctx.variables.why}. Move the start date or cancel?${note}`,
  });
  ctx.form("withdrawEscalate");
}

// An agent state's handler only opens the withdraw form beside the agent.
export function Welcome(ctx: Ctx) {
  ctx.form("withdrawWelcome");
}

export function Review(ctx: Ctx) {
  const note = ctx.variables.note ? ` ${ctx.variables.note}` : "";
  const round = Number(ctx.variables.rounds ?? 0);
  ctx.form("review", {
    message: `Review the welcome email for ${who(ctx)} (rounds of changes used: ${round} of 2). Approve it, or ask for changes with notes.${note}`,
    display: { kind: "file", path: "welcome.md", label: "Welcome email" },
  });
  ctx.form("withdrawReview");
}

export function SendWait(ctx: Ctx) {
  ctx.form("withdrawSendWait");
}

// The email system is outside the run: the outbox holds what goes out.
export async function Send(ctx: Ctx) {
  const r = ctx.variables.request ?? {};
  const body = (await ctx.files.read("welcome.md")) ?? "";
  await ctx.files.write("outbox/welcome-email.md", `To: ${r.name}\nSubject: Welcome to ${r.team}\n\n${body}`);
  if (ctx.variables.asIs)
    await ctx.files.write(
      "outbox/manager-notice.md",
      `To: the hiring manager of ${r.name}\n\nThe welcome email went out as it stands: the two rounds of changes were used. Notes not applied: ${ctx.variables.remainingNotes}\n`,
    );
}

export function DayOne(ctx: Ctx) {
  ctx.form("withdrawDayOne");
}

export function AssignBuddy(ctx: Ctx) {
  ctx.form("assignBuddy", { message: `The request names no buddy for ${who(ctx)}: assign one from the team.${ctx.variables.note ? ` ${ctx.variables.note}` : ""}` });
}

export function Meet(ctx: Ctx) {
  ctx.form("meet", { message: `${ctx.variables.buddy}: meet ${who(ctx)} today, their first day, and confirm you did.` });
}

export function Survey(ctx: Ctx) {
  ctx.form("survey");
}

export function FollowUp(ctx: Ctx) {
  const s = ctx.variables.survey ?? {};
  ctx.form("followUp", { message: `${who(ctx)} rated the first week ${s.rating} of 5: "${s.comment}". Hold a follow-up conversation and confirm it was held.` });
}
