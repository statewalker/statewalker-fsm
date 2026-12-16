// Onboarding triggers. Dates: working days are Monday to Friday. With the test knobs testDayMs
// and testToday, a working day lasts testDayMs from the moment the request was submitted
// (requestedAt, which the run treats as testToday); without them, the real calendar (UTC).
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type View = { get(k: string): unknown };

const DAY = 86400000;
const CLOCK = ["clock", "var:startDate", "var:testToday", "var:testDayMs", "var:requestedAt"] as const;

function isDate(s: unknown): boolean {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}
function isWorkingDay(t: number): boolean {
  const w = new Date(t).getUTCDay();
  return w !== 0 && w !== 6;
}
function shiftWorking(iso: string, n: number): number {
  let t = Date.parse(`${iso}T00:00:00Z`);
  const step = n < 0 ? -1 : 1;
  let left = Math.abs(n);
  while (left > 0) {
    t += step * DAY;
    if (isWorkingDay(t)) left--;
  }
  return t;
}
function workingBetween(fromIso: string, toIso: string): number {
  let t = Date.parse(`${fromIso}T00:00:00Z`);
  const end = Date.parse(`${toIso}T00:00:00Z`);
  const step = end >= t ? 1 : -1;
  let n = 0;
  while ((step > 0 && t < end) || (step < 0 && t > end)) {
    t += step * DAY;
    if (isWorkingDay(t)) n += step;
  }
  return n;
}
// The moment `offset` working days from the start date, at `hour` UTC (real calendar).
function momentOf(d: View, offset: number, hour: number): number | undefined {
  const start = d.get("var:startDate");
  if (!isDate(start)) return undefined;
  const dayMs = d.get("var:testDayMs");
  const today = d.get("var:testToday");
  const at = d.get("var:requestedAt");
  if (typeof dayMs === "number" && isDate(today) && typeof at === "number")
    return at + (workingBetween(today as string, start as string) + offset) * dayMs;
  return shiftWorking(start as string, offset) + hour * 3600000;
}
function missingItems(v: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const k of ["name", "role", "team"]) if (!String(v[k] ?? "").trim()) out.push(k);
  if (!isDate(String(v.startDate ?? "").trim())) out.push("start date (YYYY-MM-DD)");
  if (v.laptop !== "mac" && v.laptop !== "linux") out.push("laptop choice (mac or linux)");
  return out;
}
function parseShared(x: unknown): Record<string, any> {
  const s = typeof x === "string" ? x : (x as { content?: string } | undefined)?.content;
  try {
    return s ? JSON.parse(s) : {};
  } catch {
    return {};
  }
}
function plain(s: unknown): string {
  return String(s ?? "").replace(/[*_`]/g, "").replace(/\s+/g, " ").trim();
}
function welcomeProblems(text: string, d: View): string[] {
  const out: string[] = [];
  const p = plain(text);
  const want: [string, unknown][] = [
    ["the start date", d.get("var:startDate")],
    ["the start time", d.get("var:startTime") ?? "09:00"],
    ["the desk number", d.get("var:deskNumber")],
    ["the person to ask for at reception", d.get("var:manager")],
  ];
  for (const [label, value] of want)
    if (!p.includes(plain(value))) out.push(`welcome.md does not name ${label} (${plain(value)}).`);
  if (!/^##\s+First-week schedule\s*$/im.test(text)) out.push("welcome.md has no section headed '## First-week schedule'.");
  return out;
}

export const Request = observe({ watch: ["form:request", "clock"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "withdrawn" } };
  if (r?.status !== "answered") return undefined;
  const v = (r.answer?.value ?? {}) as Record<string, any>;
  const missing = missingItems(v);
  if (missing.length)
    return {
      event: "incomplete",
      assign: { request: v, note: `People Ops returned the request: missing ${missing.join(", ")}. Complete it and submit again.` },
    };
  const request = { ...v, startDate: String(v.startDate).trim(), buddy: String(v.buddy ?? "").trim() };
  return {
    event: "submitted",
    assign: { request, startDate: request.startDate, laptop: v.laptop, buddy: request.buddy, requestedAt: d.now(), note: "" },
  };
});

export const Prepare = observe(
  {
    watch: ["job:*", "var:pending", "shared:/teams/it.json", "shared:/teams/facilities.json", "shared:/teams/payroll.json", ...CLOCK],
  },
  (d) => {
    const keys = (d.get("var:pending") as string[] | undefined) ?? [];
    const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
    const declined = keys.filter((_, i) => jobs[i]?.status === "done" && jobs[i]?.outcome?.event === "declined");
    if (declined.length)
      return { event: "cancelled", assign: { status: `declinedBy:${declined.map((k) => k.replace(/-r\d+$/, "")).join(",")}` } };
    const it = d.get("shared:/teams/it.json");
    const facilities = d.get("shared:/teams/facilities.json");
    const payroll = d.get("shared:/teams/payroll.json");
    const missingTeams = [
      ...(it ? [] : ["IT"]),
      ...(facilities ? [] : ["Facilities"]),
      ...(payroll ? [] : ["Payroll"]),
    ];
    if (!missingTeams.length && keys.length && jobs.every((j) => j?.status === "done"))
      return {
        event: "confirmed",
        assign: { deskNumber: parseShared(facilities).deskNumber, assetTag: parseShared(it).assetTag, missingTeams: [], tries: 0 },
      };
    const at = momentOf(d, -5, 8);
    if (missingTeams.length && at !== undefined && d.reached(at)) return { event: "overdue", assign: { missingTeams } };
    return undefined;
  },
);

export const Escalate = observe({ watch: ["form:escalation", "var:startDate", "var:request"] }, (d) => {
  const r = d.get("form:escalation") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "escalationDeclined" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "cancel") return { event: "cancelled", assign: { status: "cancelledByHead" } };
  const old = String(d.get("var:startDate") ?? "");
  const next = String(v.newStartDate ?? "").trim();
  if (!isDate(next) || next <= old)
    return { event: "unusable", assign: { note: `Moving needs a new start date (YYYY-MM-DD) later than ${old}.` } };
  const request = { ...((d.get("var:request") as object) ?? {}), startDate: next };
  return { event: "moved", assign: { startDate: next, request, note: "" } };
});

export const WriteWelcome = observe(
  { watch: ["file:/welcome.md", "var:startDate", "var:startTime", "var:deskNumber", "var:manager", "var:tries", "var:lastWelcome", "var:feedback"] },
  (d) => {
    const text = d.get("file:/welcome.md") as string | undefined;
    if (text === undefined) return undefined;
    const problems = welcomeProblems(text, d);
    const last = d.get("var:lastWelcome");
    if (d.get("var:feedback") && last !== undefined && plain(last) === plain(text))
      problems.push("welcome.md is unchanged although the manager asked for changes.");
    const tries = (d.get("var:tries") as number | undefined) ?? 0;
    if (!problems.length) return { event: "drafted", assign: { tries: 0, lastWelcome: text } };
    const reason = problems.join(" ");
    return tries + 1 >= 3
      ? { event: "checkFailed", assign: { tries: tries + 1, checkProblems: reason } }
      : { event: "incomplete", facts: { reason }, assign: { tries: tries + 1 } };
  },
);

export const Review = observe({ watch: ["form:review", "var:changeRounds"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "withdrawn", reviewAnswer: "declined" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "approve") return { event: "approved", assign: { reviewAnswer: "approved", note: "" } };
  const changes = String(v.changes ?? "").trim();
  if (!changes) return { event: "unclear", assign: { note: "Say which changes you want." } };
  const rounds = (d.get("var:changeRounds") as number | undefined) ?? 0;
  if (rounds >= 2) return { event: "asItStands", assign: { reviewAnswer: "asItStands", feedback: changes, note: "" } };
  return {
    event: "changes",
    facts: { reason: `The manager asked for changes: ${changes}` },
    assign: { reviewAnswer: "changes", feedback: changes, changeRounds: rounds + 1, tries: 0, note: "" },
  };
});

export const TellManager = observe({ watch: ["file:/manager-notice.md"] }, (d) =>
  d.get("file:/manager-notice.md") ? "told" : undefined,
);

export const AwaitSendDate = observe({ watch: [...CLOCK] }, (d) => {
  const at = momentOf(d, -3, 8);
  return at !== undefined && d.reached(at) ? "due" : undefined;
});

export const SendWelcome = observe({ watch: ["file:/outbox/welcome-email.md"] }, (d) =>
  d.get("file:/outbox/welcome-email.md") ? "sent" : undefined,
);

export const AwaitDayOne = observe({ watch: [...CLOCK] }, (d) => {
  const at = momentOf(d, 0, 8);
  return at !== undefined && d.reached(at) ? "dayOne" : undefined;
});

export const BuddyCheck = observe({ watch: ["var:buddy"] }, (d) =>
  String(d.get("var:buddy") ?? "").trim()
    ? { event: "named", assign: { buddyRoute: "named" } }
    : { event: "none", assign: { buddyRoute: "assigned" } },
);

export const AssignBuddy = observe({ watch: ["form:buddy"] }, (d) => {
  const r = d.get("form:buddy") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "buddyNotAssigned" } };
  return r?.status === "answered" ? { event: "assigned", assign: { buddy: String(r.answer?.value?.buddy).trim() } } : undefined;
});

export const MeetNewHire = observe({ watch: ["form:meet"] }, (d) => {
  const r = d.get("form:meet") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "buddyDidNotMeet" } };
  if (r?.status !== "answered") return undefined;
  return r.answer?.value?.decision === "approve"
    ? { event: "met", assign: { buddyMet: true } }
    : { event: "cancelled", assign: { status: "buddyDidNotMeet" } };
});

export const AwaitWeekEnd = observe({ watch: [...CLOCK] }, (d) => {
  const at = momentOf(d, 4, 16);
  return at !== undefined && d.reached(at) ? "weekEnded" : undefined;
});

export const Survey = observe({ watch: ["form:survey"] }, (d) => {
  const r = d.get("form:survey") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "surveyDeclined" } };
  if (r?.status !== "answered") return undefined;
  const survey = r.answer?.value ?? {};
  return Number(survey.rating) <= 2 ? { event: "low", assign: { survey } } : { event: "satisfied", assign: { survey } };
});

export const FollowUp = observe({ watch: ["form:followUp"] }, (d) => {
  const r = d.get("form:followUp") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "followUpDeclined" } };
  return r?.status === "answered" ? { event: "held", assign: { followUpNotes: r.answer?.value?.notes } } : undefined;
});

export const Completed = observe({ watch: ["state:visit"] }, () => "completed");
