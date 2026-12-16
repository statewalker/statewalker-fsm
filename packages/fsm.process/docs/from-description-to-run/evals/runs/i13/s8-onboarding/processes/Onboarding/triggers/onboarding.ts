// Triggers of the Onboarding process. Dates of the source (start date, three/five working days before
// it, end of the first week) are mapped onto run time: t0 (when the request was completed) plus the
// working days from `today` (default: the date of t0) to the date, times `workingDayMs`.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type D = { get(key: string): unknown; reached(t: number): boolean };

const DAY = 86400000;
const MIDNIGHT = "T00:00:00Z";
const REQUIRED: [string, string][] = [
  ["name", "the new hire's name"],
  ["role", "the role"],
  ["team", "the team"],
  ["startDate", "the start date"],
  ["laptop", "the laptop choice (Mac or Linux)"],
];
const STATUS = { withdrawn: "withdrawn", requestDeclined: "requestDeclined", teamDeclined: "teamDeclined", headCancelled: "headCancelled", notCompleted: "notCompleted" };
const ANSWER = { approved: "approved", changes: "changes", declined: "declined" };
const MISSING = { survey: "survey", followUp: "followUp" };
const ROUTE = { followUp: "followUp", done: "done" };
const NOTES = {
  changes: "Say which changes you want in the welcome email.",
  date: "Give a valid new start date (YYYY-MM-DD) later than the current one, or cancel.",
  unchanged: "welcome.md is unchanged since the previous draft",
};
const MAX_CHECKS = 3;
const MAX_ROUNDS = 2;

function isDate(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + MIDNIGHT));
}
function workingDays(from: string, to: string): number {
  const a = Date.parse(from + MIDNIGHT), b = Date.parse(to + MIDNIGHT);
  let n = 0;
  for (let t = Math.min(a, b) + DAY; t <= Math.max(a, b); t += DAY) {
    const w = new Date(t).getUTCDay();
    if (w !== 0 && w !== 6) n++;
  }
  return b >= a ? n : -n;
}
// Run time of the start date plus `offset` working days.
function at(d: D, offset: number): number | undefined {
  const t0 = d.get("var:t0"), start = d.get("var:startDate");
  const day = (d.get("var:workingDayMs") as number | undefined) ?? DAY;
  if (typeof t0 !== "number" || !isDate(start)) return undefined;
  const given = d.get("var:today");
  const today = isDate(given) ? given : new Date(t0).toISOString().slice(0, 10);
  return t0 + (workingDays(today, start) + offset) * day;
}
function missingOf(v: Record<string, unknown>): string[] {
  const out = REQUIRED.filter(([k]) => !String(v[k] ?? "").trim()).map(([, label]) => label);
  if (String(v.startDate ?? "").trim() && !isDate(v.startDate)) out.push("a start date in the form YYYY-MM-DD");
  return out;
}
function welcomeProblems(text: string, d: D): string[] {
  const out: string[] = [];
  const need: [string, unknown][] = [
    ["the start date", d.get("var:startDate")],
    ["the start time", d.get("var:startTime")],
    ["the desk number", d.get("var:deskNumber")],
    ["who to ask for at reception", d.get("var:receptionContact")],
  ];
  for (const [label, value] of need) if (!value || !text.includes(String(value))) out.push(`${label} (${value}) is missing`);
  if (!/^## First week\s*$/m.test(text)) out.push("the `## First week` schedule heading is missing");
  const last = d.get("var:lastDraft");
  if (typeof last === "string" && last === text) out.push(NOTES.unchanged);
  return out;
}
const withdrawn = (d: D, id: string) => (d.get(`form:${id}`) as Request | undefined)?.status === "answered";
const blank = (s: unknown) => !String(s ?? "").trim();

export const Request = observe({ watch: ["form:request", "state:enteredAt"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: STATUS.requestDeclined } };
  if (r?.status !== "answered") return undefined;
  const v = (r.answer?.value ?? {}) as Record<string, unknown>;
  const missing = missingOf(v);
  if (missing.length) return { event: "incomplete", assign: { request: v, note: `People Ops returned the request: missing ${missing.join("; ")}.` } };
  return { event: "complete", assign: { request: v, startDate: v.startDate, t0: d.get("state:enteredAt"), note: "" } };
});

export const Prepare = observe(
  { watch: ["job:*", "var:pending", "form:withdrawPrepare", "clock", "var:t0", "var:today", "var:startDate", "var:workingDayMs"] },
  (d) => {
    if (withdrawn(d, "withdrawPrepare")) return { event: "withdrawn", assign: { status: STATUS.withdrawn } };
    const keys = (d.get("var:pending") as string[] | undefined) ?? [];
    const jobs = keys.map((k) => [k, d.get(`job:${k}`) as Job | undefined] as const);
    const declined = jobs.find(([, j]) => j?.status === "done" && j.outcome?.event === "declined");
    if (declined) return { event: "teamDeclined", assign: { status: STATUS.teamDeclined, declinedTeam: declined[0] } };
    if (keys.length && jobs.every(([, j]) => j?.status === "done")) return "confirmed";
    const deadline = at(d, -5);
    return deadline !== undefined && d.reached(deadline) ? "late" : undefined;
  },
);

export const Escalate = observe({ watch: ["form:escalate", "var:startDate"] }, (d) => {
  const r = d.get("form:escalate") as Request | undefined;
  if (r?.status === "declined") return { event: "cancel", assign: { status: STATUS.headCancelled } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "cancel") return { event: "cancel", assign: { status: STATUS.headCancelled } };
  const current = d.get("var:startDate") as string;
  if (!isDate(v.newStartDate) || v.newStartDate <= current) return { event: "unclear", assign: { note: NOTES.date } };
  return { event: "move", assign: { startDate: v.newStartDate, previousStartDate: current, note: "" } };
});

export const Collect = observe({ watch: ["var:assetTag", "var:deskNumber", "var:contract"] }, (d) =>
  d.get("var:assetTag") && d.get("var:deskNumber") && d.get("var:contract") ? { event: "collected", assign: { tries: 0 } } : undefined,
);

export const WriteWelcome = observe(
  { watch: ["file:/welcome.md", "var:startDate", "var:startTime", "var:deskNumber", "var:receptionContact", "var:lastDraft", "var:tries", "form:withdrawWelcome"] },
  (d) => {
    if (withdrawn(d, "withdrawWelcome")) return { event: "withdrawn", assign: { status: STATUS.withdrawn } };
    const text = d.get("file:/welcome.md") as string | undefined;
    if (!text) return undefined;
    const problems = welcomeProblems(text, d);
    if (!problems.length) return { event: "drafted", assign: { lastDraft: text } };
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    if (tries >= MAX_CHECKS) return { event: "checkFailed", assign: { tries, lastDraft: text, checkNotes: problems } };
    return { event: "fix", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { tries, lastDraft: text } };
  },
);

export const ReviewWelcome = observe({ watch: ["form:review", "form:withdrawReview", "var:rounds"] }, (d) => {
  if (withdrawn(d, "withdrawReview")) return { event: "withdrawn", assign: { status: STATUS.withdrawn } };
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "asIs", assign: { reviewAnswer: ANSWER.declined, sentAsIs: true, note: "" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "approve") return { event: "approve", assign: { reviewAnswer: ANSWER.approved, note: "", feedback: "" } };
  if (blank(v.changes)) return { event: "unclear", assign: { note: NOTES.changes } };
  const rounds = ((d.get("var:rounds") as number | undefined) ?? 0) + 1;
  if (rounds >= MAX_ROUNDS)
    return { event: "asIs", assign: { reviewAnswer: ANSWER.changes, rounds, sentAsIs: true, pendingChanges: v.changes, note: "" } };
  return { event: "changes", facts: { reason: v.changes }, assign: { reviewAnswer: ANSWER.changes, rounds, feedback: v.changes, tries: 0, note: "" } };
});

export const AwaitSend = observe(
  { watch: ["clock", "form:withdrawSend", "var:t0", "var:today", "var:startDate", "var:workingDayMs"] },
  (d) => {
    if (withdrawn(d, "withdrawSend")) return { event: "withdrawn", assign: { status: STATUS.withdrawn } };
    const t = at(d, -3);
    return t !== undefined && d.reached(t) ? "sendTime" : undefined;
  },
);

export const SendWelcome = observe({ watch: ["var:sent"] }, (d) => (d.get("var:sent") ? "sent" : undefined));

export const AwaitDayOne = observe(
  { watch: ["clock", "form:withdrawDayOne", "var:t0", "var:today", "var:startDate", "var:workingDayMs"] },
  (d) => {
    if (withdrawn(d, "withdrawDayOne")) return { event: "withdrawn", assign: { status: STATUS.withdrawn } };
    const t = at(d, 0);
    return t !== undefined && d.reached(t) ? "dayOne" : undefined;
  },
);

export const Cancelled = observe({ watch: ["state:visit"] }, () => "cancelled");

export const BuddyCheck = observe({ watch: ["var:request"] }, (d) => {
  const buddy = String((d.get("var:request") as Record<string, unknown> | undefined)?.buddy ?? "").trim();
  return buddy ? { event: "named", assign: { buddy } } : "none";
});

export const AssignBuddy = observe({ watch: ["form:assignBuddy"] }, (d) => {
  const r = d.get("form:assignBuddy") as Request | undefined;
  if (r?.status === "declined") return { event: "noBuddy", assign: { buddyMet: false } };
  return r?.status === "answered" ? { event: "assigned", assign: { buddy: String(r.answer?.value?.buddy).trim() } } : undefined;
});

export const MeetBuddy = observe({ watch: ["form:meet"] }, (d) => {
  const r = d.get("form:meet") as Request | undefined;
  if (r?.status === "declined") return { event: "notMet", assign: { buddyMet: false } };
  if (r?.status !== "answered") return undefined;
  return r.answer?.value?.decision === "approve" ? { event: "met", assign: { buddyMet: true } } : { event: "notMet", assign: { buddyMet: false } };
});

export const AwaitWeekEnd = observe({ watch: ["clock", "var:t0", "var:today", "var:startDate", "var:workingDayMs"] }, (d) => {
  const t = at(d, 4);
  return t !== undefined && d.reached(t) ? "weekEnd" : undefined;
});

export const Survey = observe({ watch: ["form:survey"] }, (d) => {
  const r = d.get("form:survey") as Request | undefined;
  if (r?.status === "declined") return { event: "notCompleted", assign: { missing: MISSING.survey, status: STATUS.notCompleted } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  return { event: "answered", assign: { survey: { rating: Number(v.rating), comment: v.comment ?? "" } } };
});

export const RatingCheck = observe({ watch: ["var:survey"] }, (d) => {
  const rating = (d.get("var:survey") as { rating?: number } | undefined)?.rating;
  if (rating === undefined) return undefined;
  return rating <= 2 ? { event: "low", assign: { route: ROUTE.followUp } } : { event: "ok", assign: { route: ROUTE.done } };
});

export const FollowUp = observe({ watch: ["form:followUp"] }, (d) => {
  const r = d.get("form:followUp") as Request | undefined;
  if (r?.status === "answered" && r.answer?.value?.decision === "approve")
    return { event: "held", assign: { followUp: { held: true, notes: r.answer?.value?.comment ?? "" } } };
  if (r?.status === "answered" || r?.status === "declined")
    return { event: "notCompleted", assign: { missing: MISSING.followUp, status: STATUS.notCompleted } };
  return undefined;
});

export const Done = observe({ watch: ["state:visit"] }, () => "completed");
