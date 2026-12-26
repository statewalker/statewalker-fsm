// Onboarding's triggers: one per leaf, named as the state; only `observe` is imported from the engine.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const DAY = 86400000;
const TEAMS = ["it", "facilities", "payroll"];
const LAPTOPS = ["Mac", "Linux"];
const LABELS: Record<string, string> = { name: "the new hire's name", role: "the role", team: "the team", startDate: "the start date", laptop: "the laptop choice (Mac or Linux)" };

// n working days from t (negative: before). At the default length a working day is a calendar day
// and Saturdays and Sundays are skipped (no holidays); at a test length it is a plain multiple.
function workingDays(t: number, n: number, wd: number): number {
  if (wd !== DAY) return t + n * wd;
  let d = t;
  let left = Math.abs(n);
  while (left > 0) {
    d += Math.sign(n) * DAY;
    const w = new Date(d).getUTCDay();
    if (w !== 0 && w !== 6) left--;
  }
  return d;
}
const text = (v: unknown) => String(v ?? "").trim();
const isoDate = (t: number) => new Date(t).toISOString().slice(0, 10);
const parseDate = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(`${s}T00:00:00Z`) : NaN);
const content = (v: unknown) => (typeof v === "string" ? v : (v as { content?: string } | undefined)?.content);
const json = (v: unknown) => {
  const c = content(v);
  if (!c) return undefined;
  try {
    return JSON.parse(c);
  } catch {
    return undefined;
  }
};
const withdrawn = (d: { get(k: any): unknown }, id: string) => {
  const r = d.get(`form:${id}`) as Request | undefined;
  return r?.status === "answered";
};
const WITHDRAWN = { event: "withdrawn", assign: { status: "withdrawn" } };

// The manager's request, returned with a note while an item is missing; the start date defaults to the offer's.
export const Request = observe({ watch: ["form:request", "form:withdrawRequest", "var:startAt"] }, (d) => {
  if (withdrawn(d, "withdrawRequest")) return WITHDRAWN;
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: "declined" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const offer = d.get("var:startAt") as number | undefined;
  const given = text(v.startDate);
  const startAt = given ? parseDate(given) : typeof offer === "number" ? offer : NaN;
  const missing: string[] = [];
  for (const k of ["name", "role", "team"]) if (!text(v[k])) missing.push(LABELS[k]);
  if (!Number.isFinite(startAt)) missing.push(given ? `a start date as YYYY-MM-DD (not "${given}")` : LABELS.startDate);
  if (!LAPTOPS.includes(text(v.laptop))) missing.push(LABELS.laptop);
  if (missing.length) return { event: "incomplete", assign: { note: `People Ops returned the request: missing ${missing.join(", ")}.`, lastRequest: v } };
  const startDate = isoDate(startAt);
  const request = {
    name: text(v.name), role: text(v.role), team: text(v.team), startDate, laptop: text(v.laptop),
    buddy: text(v.buddy), contractFile: text(v.contractFile),
  };
  return { event: "submitted", assign: { request, startDate, startAt, note: "" } };
});

// The join over the three teams' shared results, the escalation clock, and the withdraw form.
export const Teams = observe(
  {
    watch: [
      "job:*", "var:pending", "clock", "var:startAt", "var:workingDayMs", "form:withdrawTeams",
      "shared:/teams/it.json", "shared:/teams/facilities.json", "shared:/teams/payroll.json",
    ],
  },
  (d) => {
    if (withdrawn(d, "withdrawTeams")) return WITHDRAWN;
    const results: Record<string, any> = {};
    for (const t of TEAMS) results[t] = json(d.get(`shared:/teams/${t}.json`));
    const missing = TEAMS.filter((t) => !results[t]);
    if (!missing.length) return { event: "confirmed", assign: { confirmations: results, missing: [], why: "" } };
    const keys = (d.get("var:pending") as string[] | undefined) ?? [];
    const ended = keys.filter((k) => {
      const j = d.get(`job:${k}`) as Job | undefined;
      return j?.status === "failed" || (j?.status === "done" && j.outcome?.event !== "confirmed");
    });
    if (ended.length) return { event: "unconfirmed", assign: { missing, why: `${ended.map((k) => k.split("-")[0]).join(", ")} ended without confirming` } };
    const deadline = workingDays(Number(d.get("var:startAt")), -5, Number(d.get("var:workingDayMs")));
    if (d.reached(deadline)) return { event: "overdue", assign: { missing, why: "not confirmed five working days before the start date" } };
    return undefined;
  },
);

// The Head of People moves the start date (asked again without a valid date) or cancels.
export const Escalate = observe({ watch: ["form:escalation", "form:withdrawEscalate"] }, (d) => {
  if (withdrawn(d, "withdrawEscalate")) return WITHDRAWN;
  const r = d.get("form:escalation") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: "declined" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "cancel") return { event: "stopped", assign: { headDecision: "cancel", status: "cancelledByHead" } };
  const date = text(v.newStartDate);
  const at = parseDate(date);
  if (!Number.isFinite(at)) return { event: "noDate", assign: { note: `Give the new start date as YYYY-MM-DD${date ? ` (not "${date}")` : ""}.` } };
  return { event: "moved", assign: { headDecision: "move", startDate: isoDate(at), startAt: at, note: "" } };
});

// The welcome email's check: every fact of the outcome, bounded (no person in this loop); after the
// manager's notes an unchanged file is no revision.
export const Welcome = observe(
  { watch: ["file:/welcome.md", "var:confirmations", "var:startTime", "var:tries", "var:revising", "var:acceptedText", "form:withdrawWelcome"] },
  (d) => {
    if (withdrawn(d, "withdrawWelcome")) return WITHDRAWN;
    const body = String(d.get("file:/welcome.md") ?? "");
    const desk = text((d.get("var:confirmations") as any)?.facilities?.desk);
    const startTime = text(d.get("var:startTime"));
    const lines = body.split("\n").map((l) => l.replace(/[*_`]/g, "").trim());
    const value = (label: string) => text(lines.find((l) => l.toLowerCase().startsWith(label.toLowerCase()))?.slice(label.length));
    const problems: string[] = [];
    if (!body.trim()) problems.push("welcome.md is empty");
    if (!startTime || !value("Start time:").startsWith(startTime)) problems.push(`welcome.md has no line "Start time: ${startTime}"`);
    if (value("Desk:") !== desk) problems.push(`welcome.md has no line "Desk: ${desk}"`);
    if (!value("Ask for at reception:")) problems.push(`welcome.md has no line "Ask for at reception: <a person>"`);
    const week = body.split(/^## First week[^\n]*$/m)[1];
    if (week === undefined) problems.push(`welcome.md has no heading "## First week"`);
    else if (!week.split(/^#/m)[0].trim()) problems.push(`welcome.md's "## First week" section is empty`);
    if (!problems.length && d.get("var:revising") && body === String(d.get("var:acceptedText") ?? ""))
      problems.push("welcome.md is unchanged: apply the manager's notes");
    if (!problems.length) return { event: "written", assign: { tries: 0, acceptedText: body, revising: false } };
    const tries = Number(d.get("var:tries") ?? 0) + 1;
    const reason = `Check: ${problems.join("; ")}.`;
    return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
  },
);

// The manager's review: two rounds of changes; a third request sends the email as it stands.
export const Review = observe({ watch: ["form:review", "form:withdrawReview", "var:rounds"] }, (d) => {
  if (withdrawn(d, "withdrawReview")) return WITHDRAWN;
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "decline", assign: { status: "declined" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { reviewDecision: "approve", asIs: false, note: "" } };
  const notes = text(v.notes);
  if (!notes) return { event: "noNotes", assign: { note: "Say what to change in the welcome email." } };
  const rounds = Number(d.get("var:rounds") ?? 0);
  if (rounds >= 2) return { event: "acceptedAsIs", assign: { reviewDecision: "changes", asIs: true, remainingNotes: notes, note: "" } };
  return { event: "changes", facts: { reason: notes }, assign: { reviewDecision: "changes", feedback: notes, rounds: rounds + 1, revising: true, note: "" } };
});

export const SendWait = observe({ watch: ["clock", "var:startAt", "var:workingDayMs", "form:withdrawSendWait"] }, (d) => {
  if (withdrawn(d, "withdrawSendWait")) return WITHDRAWN;
  return d.reached(workingDays(Number(d.get("var:startAt")), -3, Number(d.get("var:workingDayMs")))) ? "due" : undefined;
});

export const Send = observe({ watch: ["file:/outbox/welcome-email.md"] }, (d) => (d.get("file:/outbox/welcome-email.md") ? "sent" : undefined));

export const DayOne = observe({ watch: ["clock", "var:startAt", "form:withdrawDayOne"] }, (d) => {
  if (withdrawn(d, "withdrawDayOne")) return WITHDRAWN;
  return d.reached(Number(d.get("var:startAt"))) ? "started" : undefined;
});

export const Cancelled = observe({ watch: ["state:visit"] }, () => "cancelled");

export const Buddy = observe({ watch: ["var:request"] }, (d) => {
  const buddy = text((d.get("var:request") as any)?.buddy);
  return buddy ? { event: "named", assign: { buddy, route: "meet" } } : { event: "unnamed", assign: { route: "assign" } };
});

export const AssignBuddy = observe({ watch: ["form:assignBuddy"] }, (d) => {
  const r = d.get("form:assignBuddy") as Request | undefined;
  if (r?.status === "declined") return { event: "noBuddy", assign: { buddy: "", buddyMet: false } };
  if (r?.status !== "answered") return undefined;
  const buddy = text(r.answer?.value?.buddy);
  if (!buddy) return { event: "unusable", assign: { note: "Give the buddy's name." } };
  return { event: "assigned", assign: { buddy, note: "" } };
});

export const Meet = observe({ watch: ["form:meet"] }, (d) => {
  const r = d.get("form:meet") as Request | undefined;
  if (r?.status === "declined" || r?.answer?.value?.decision === "reject") return { event: "notMet", assign: { buddyMet: false } };
  return r?.status === "answered" ? { event: "met", assign: { buddyMet: true } } : undefined;
});

export const EndOfWeek = observe({ watch: ["clock", "var:startAt", "var:workingDayMs"] }, (d) =>
  d.reached(workingDays(Number(d.get("var:startAt")), 4, Number(d.get("var:workingDayMs")))) ? "weekEnded" : undefined,
);

export const Survey = observe({ watch: ["form:survey"] }, (d) => {
  const r = d.get("form:survey") as Request | undefined;
  if (r?.status === "declined") return { event: "notCompleted", assign: { status: "surveyDeclined" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  return { event: "answered", assign: { survey: { rating: Number(v.rating), comment: text(v.comment) } } };
});

export const Rating = observe({ watch: ["var:survey"] }, (d) => {
  const rating = Number((d.get("var:survey") as any)?.rating);
  return rating <= 2 ? { event: "low", assign: { route: "followUp" } } : { event: "fine", assign: { route: "complete" } };
});

export const FollowUp = observe({ watch: ["form:followUp"] }, (d) => {
  const r = d.get("form:followUp") as Request | undefined;
  if (r?.status === "declined" || r?.answer?.value?.decision === "reject") return { event: "notCompleted", assign: { followUpHeld: false, status: "followUpNotHeld" } };
  return r?.status === "answered" ? { event: "held", assign: { followUpHeld: true } } : undefined;
});

export const Complete = observe({ watch: ["state:visit"] }, () => "completed");
