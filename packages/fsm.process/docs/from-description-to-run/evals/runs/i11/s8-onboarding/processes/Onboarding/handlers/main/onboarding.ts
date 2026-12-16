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

const DAY = 86400000;
function sendDate(iso: string): string {
  let t = Date.parse(`${iso}T00:00:00Z`);
  let left = 3;
  while (left > 0) {
    t -= DAY;
    const w = new Date(t).getUTCDay();
    if (w !== 0 && w !== 6) left--;
  }
  return new Date(t).toISOString().slice(0, 10);
}

export function Request(ctx: Ctx) {
  const note = ctx.variables.note;
  ctx.form("request", {
    default: ctx.variables.request,
    message: note
      ? note
      : "Fill in the onboarding request: the new hire's name, role, team, start date (YYYY-MM-DD), laptop (mac or linux) and, optionally, a buddy.",
  });
}

// Spawns the teams that have not confirmed yet (all of them on the first visit; after the start
// date was moved, only the rest), each under a key per round.
export async function Prepare(ctx: Ctx) {
  const v = ctx.variables;
  const suffix = ctx.visit === 1 ? "" : `-r${ctx.visit}`;
  const keys: string[] = [];
  if (!(await ctx.shared.read("teams/it.json"))) {
    keys.push(`it${suffix}`);
    ctx.spawn(`it${suffix}`, {
      process: "It",
      parameters: { name: v.request?.name, laptop: v.laptop, ...(typeof v.testDayMs === "number" ? { dayMs: v.testDayMs } : {}) },
    });
  }
  if (!(await ctx.shared.read("teams/facilities.json"))) {
    keys.push(`facilities${suffix}`);
    ctx.spawn(`facilities${suffix}`, { process: "Facilities", parameters: { name: v.request?.name, team: v.request?.team } });
  }
  if (!(await ctx.shared.read("teams/payroll.json"))) {
    keys.push(`payroll${suffix}`);
    ctx.spawn(`payroll${suffix}`, {
      process: "Payroll",
      parameters: { name: v.request?.name, ...(v.contractFile ? { contractFile: v.contractFile } : {}) },
    });
  }
  ctx.variables.pending = keys;
}

export function Escalate(ctx: Ctx) {
  const v = ctx.variables;
  const missing = (v.missingTeams ?? []).join(", ");
  ctx.form("escalation", {
    message: `${v.note ? `${v.note} ` : ""}Not confirmed five working days before the start date ${v.startDate}: ${missing}. Move the start date (newStartDate, YYYY-MM-DD) or cancel the onboarding.`,
  });
}

export function Review(ctx: Ctx) {
  const v = ctx.variables;
  const left = 2 - (v.changeRounds ?? 0);
  ctx.form("review", {
    message: `${v.note ? `${v.note} ` : ""}Approve the welcome email for ${v.request?.name}, or ask for changes (say which). Rounds of changes left: ${Math.max(left, 0)}; after that it goes out as it stands.`,
    display: { kind: "file", path: "welcome.md", label: "Welcome email" },
  });
}

export async function TellManager(ctx: Ctx) {
  const v = ctx.variables;
  await ctx.files.write(
    "manager-notice.md",
    `To: ${v.manager}\n\nThe two rounds of changes to the welcome email for ${v.request?.name} are used up. People Ops sends it as it stands.\n\nYour last request, not applied: ${v.feedback}\n`,
  );
}

export async function SendWelcome(ctx: Ctx) {
  const v = ctx.variables;
  const text = (await ctx.files.read("welcome.md")) ?? "";
  await ctx.files.write(
    "outbox/welcome-email.md",
    `To: ${v.request?.name} (new hire)\nFrom: People Operations\nSubject: Welcome to the ${v.request?.team} team\nSend on: ${sendDate(v.startDate)} (three working days before ${v.startDate})\n\n${text}`,
  );
}

export function AssignBuddy(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("buddy", { message: `No buddy was named for ${v.request?.name}. Assign one from the ${v.request?.team} team.` });
}

export function MeetNewHire(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("meet", { message: `${v.buddy}: meet ${v.request?.name} on day one (${v.startDate}) and confirm.` });
}

export function Survey(ctx: Ctx) {
  ctx.form("survey", { message: `${ctx.variables.request?.name}, how was your first week? Rate it from 1 to 5 and add a comment.` });
}

export function FollowUp(ctx: Ctx) {
  const s = ctx.variables.survey ?? {};
  ctx.form("followUp", {
    message: `${ctx.variables.request?.name} rated the first week ${s.rating}: "${s.comment}". Hold a follow-up conversation and note what was said.`,
  });
}
