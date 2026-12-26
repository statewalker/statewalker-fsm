// Onboarding's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const DAY = 86400000;
const TEAMS = ["it", "facilities", "payroll"];
const FIELDS = ["name", "role", "team", "laptop"];
const SPACES = /\s+/g;

// Working days: at the default day length the calendar skips Saturdays and Sundays; a shorter test day counts plainly.
function shiftWorkingDays(ms: number, n: number, dayMs: number): number {
  if (dayMs !== DAY) return ms + n * dayMs;
  let t = ms;
  let left = Math.abs(n);
  const step = n < 0 ? -DAY : DAY;
  while (left > 0) {
    t += step;
    const wd = new Date(t).getUTCDay();
    if (wd !== 0 && wd !== 6) left -= 1;
  }
  return t;
}
function parseDate(v: unknown): number | undefined {
  const s = String(v ?? "").trim();
  if (!s) return undefined;
  const ms = Date.parse(s);
  return Number.isFinite(ms) ? ms : undefined;
}
// The dates every later wait reads, from the start date.
function dates(startAt: number, dayMs: number) {
  return {
    startAt,
    startDateText: new Date(startAt).toISOString().slice(0, 10),
    escalateAt: shiftWorkingDays(startAt, -5, dayMs),
    sendAt: shiftWorkingDays(startAt, -3, dayMs),
    surveyAt: shiftWorkingDays(startAt, 4, dayMs) + (dayMs === DAY ? DAY : dayMs) - 1,
  };
}
const withdrawn = (r?: Request) => r?.status === "answered";

export const Request = observe(
  { watch: ["form:request", "form:withdrawRequest", "var:offerStartDate", "var:workingDayMs"] },
  (d) => {
    if (withdrawn(d.get("form:withdrawRequest") as Request | undefined))
      return { event: "offerWithdrawn", assign: { status: "offer withdrawn" } };
    const r = d.get("form:request") as Request | undefined;
    if (r?.status === "declined") return { event: "requestDeclined", assign: { status: "declined: request" } };
    if (r?.status !== "answered") return undefined;
    const v = r.answer?.value ?? {};
    const missing = FIELDS.filter((f) => !String(v[f] ?? "").replace(SPACES, ""));
    const startAt = parseDate(v.startDate) ?? (Number(d.get("var:offerStartDate")) || undefined);
    if (startAt === undefined) missing.push("start date");
    if (missing.length) {
      const note = `People Ops returned the request: missing ${missing.join(", ")}.`;
      return { event: "incomplete", facts: { reason: note }, assign: { note, requestDraft: v } };
    }
    const request = {
      name: String(v.name).trim(),
      role: String(v.role).trim(),
      team: String(v.team).trim(),
      laptop: v.laptop,
      buddy: String(v.buddy ?? "").trim(),
    };
    const dayMs = Number(d.get("var:workingDayMs")) || DAY;
    return { event: "submitted", assign: { request, note: "", ...dates(startAt as number, dayMs) } };
  },
);

// The join: the three confirmations in the shared data; a child ended without its file; or the escalation deadline.
export const Setup = observe(
  { watch: ["job:*", "shared:/confirmations/*", "clock", "var:escalateAt", "var:pending", "form:withdrawSetup"] },
  (d) => {
    if (withdrawn(d.get("form:withdrawSetup") as Request | undefined))
      return { event: "offerWithdrawn", assign: { status: "offer withdrawn" } };
    const names = d.list("shared:/confirmations").map((e: { name: string }) => String(e.name).split("/").pop());
    const missing = TEAMS.filter((t) => !names.includes(`${t}.json`));
    if (!missing.length) return { event: "allConfirmed", assign: { missing: [] } };
    const pending = (d.get("var:pending") as string[] | undefined) ?? [];
    const declined = pending.filter((k) => {
      const j = d.get(`job:${k}`) as Job | undefined;
      return j?.status === "done" && missing.includes(k.split("-")[0]);
    });
    if (declined.length) return { event: "teamDeclined", assign: { missing } };
    const at = Number(d.get("var:escalateAt"));
    if (Number.isFinite(at) && d.reached(at)) return { event: "overdue", assign: { missing } };
    return undefined;
  },
);

export const Escalate = observe(
  { watch: ["form:escalation", "form:withdrawEscalate", "var:workingDayMs"] },
  (d) => {
    if (withdrawn(d.get("form:withdrawEscalate") as Request | undefined))
      return { event: "offerWithdrawn", assign: { status: "offer withdrawn" } };
    const r = d.get("form:escalation") as Request | undefined;
    if (r?.status === "declined") return { event: "escalationDeclined", assign: { status: "declined: escalation" } };
    const v = r?.answer?.value;
    if (!v) return undefined;
    if (v.decision === "cancel") return { event: "headCancelled", assign: { headDecision: "cancel", status: "cancelled by the Head of People" } };
    const at = parseDate(v.newStartDate);
    if (at === undefined) {
      const note = "Give the new start date to move to.";
      return { event: "unusable", facts: { reason: note }, assign: { note } };
    }
    const dayMs = Number(d.get("var:workingDayMs")) || DAY;
    return { event: "moved", assign: { headDecision: "move", note: "", ...dates(at, dayMs) } };
  },
);

export const Gather = observe({ watch: ["var:confirmations"] }, (d) => (d.get("var:confirmations") ? "gathered" : undefined));

// The welcome email's check: every required part; a revision must differ from the draft the manager saw.
export const Draft = observe(
  {
    watch: [
      "file:/welcome-email.md", "var:tries", "var:confirmations", "var:startTime", "var:reviewStatus", "var:seenDraft",
      "form:withdrawDraft",
    ],
  },
  (d) => {
    if (withdrawn(d.get("form:withdrawDraft") as Request | undefined))
      return { event: "offerWithdrawn", assign: { status: "offer withdrawn" } };
    const text = String(d.get("file:/welcome-email.md") ?? "");
    const desk = String((d.get("var:confirmations") as any)?.deskNumber ?? "").trim();
    const startTime = String(d.get("var:startTime") ?? "").trim();
    const problems: string[] = [];
    const line = (prefix: string) => text.split("\n").find((l) => l.replace(/[*_`]/g, "").trim().startsWith(prefix));
    const start = line("Start:");
    if (!start || (startTime && !start.includes(startTime))) problems.push(`a line "Start: <date> at ${startTime}"`);
    const deskLine = line("Desk:");
    if (!deskLine || !deskLine.includes(desk)) problems.push(`a line "Desk: ${desk}"`);
    const reception = line("At reception, ask for:");
    if (!reception || !reception.split(":").slice(1).join(":").trim()) problems.push(`a line "At reception, ask for: <person>"`);
    if (!/^##\s+First week\s*\n+\s*\S/m.test(text)) problems.push(`a heading "## First week" followed by the schedule`);
    const revising = d.get("var:reviewStatus") === "changesRequested";
    if (revising && text.trim() === String(d.get("var:seenDraft") ?? "").trim())
      problems.push("changes: the email is unchanged since the manager asked for changes");
    if (!problems.length) return { event: "drafted", assign: { tries: 0 } };
    const tries = Number(d.get("var:tries") ?? 0) + 1;
    const reason = `Check: welcome-email.md needs ${problems.join("; ")}.`;
    return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
  },
);

export const Review = observe(
  { watch: ["form:review", "form:withdrawReview", "var:rounds", "file:/welcome-email.md"] },
  (d) => {
    if (withdrawn(d.get("form:withdrawReview") as Request | undefined))
      return { event: "offerWithdrawn", assign: { status: "offer withdrawn" } };
    const r = d.get("form:review") as Request | undefined;
    if (r?.status === "declined") return { event: "reviewDeclined", assign: { reviewStatus: "declined" } };
    const v = r?.answer?.value;
    if (!v) return undefined;
    if (v.decision === "approve") return { event: "approved", assign: { reviewStatus: "approved", changes: "" } };
    const comment = String(v.comment ?? "").trim() || "Revise the email.";
    const rounds = Number(d.get("var:rounds") ?? 0);
    if (rounds >= 2) return { event: "acceptedAsIs", assign: { reviewStatus: "asIs", remainingChanges: comment } };
    return {
      event: "changesRequested",
      facts: { reason: comment },
      assign: { reviewStatus: "changesRequested", changes: comment, rounds: rounds + 1, seenDraft: String(d.get("file:/welcome-email.md") ?? "") },
    };
  },
);

export const SendWait = observe({ watch: ["clock", "var:sendAt", "form:withdrawSend"] }, (d) => {
  if (withdrawn(d.get("form:withdrawSend") as Request | undefined)) return { event: "offerWithdrawn", assign: { status: "offer withdrawn" } };
  return d.reached(Number(d.get("var:sendAt"))) ? "due" : undefined;
});

export const Send = observe({ watch: ["file:/outbox/welcome-email.md"] }, (d) => (d.get("file:/outbox/welcome-email.md") ? "sent" : undefined));

export const DayOneWait = observe({ watch: ["clock", "var:startAt", "form:withdrawDayOne"] }, (d) => {
  if (withdrawn(d.get("form:withdrawDayOne") as Request | undefined)) return { event: "offerWithdrawn", assign: { status: "offer withdrawn" } };
  return d.reached(Number(d.get("var:startAt"))) ? "dayOne" : undefined;
});

export const Buddy = observe({ watch: ["var:request"] }, (d) => {
  const buddy = String((d.get("var:request") as any)?.buddy ?? "").trim();
  return buddy ? { event: "named", assign: { buddy, route: "meet" } } : { event: "unnamed", assign: { route: "assign" } };
});

export const AssignBuddy = observe({ watch: ["form:buddy"] }, (d) => {
  const r = d.get("form:buddy") as Request | undefined;
  if (r?.status === "declined") return { event: "noBuddy", assign: { buddyStatus: "none" } };
  if (r?.status !== "answered") return undefined;
  const buddy = String(r.answer?.value?.buddy ?? "").trim();
  return buddy ? { event: "assigned", assign: { buddy } } : { event: "noBuddy", assign: { buddyStatus: "none" } };
});

export const Meet = observe({ watch: ["form:meeting"] }, (d) => {
  const r = d.get("form:meeting") as Request | undefined;
  if (r?.status === "declined") return { event: "notMet", assign: { buddyStatus: "notMet" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  return v.decision === "approve" ? { event: "met", assign: { buddyStatus: "met" } } : { event: "notMet", assign: { buddyStatus: "notMet" } };
});

export const SurveyWait = observe({ watch: ["clock", "var:surveyAt"] }, (d) => (d.reached(Number(d.get("var:surveyAt"))) ? "weekEnded" : undefined));

export const Survey = observe({ watch: ["form:survey"] }, (d) => {
  const r = d.get("form:survey") as Request | undefined;
  if (r?.status === "declined") return { event: "surveyDeclined", assign: { status: "declined: survey" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  const survey = { rating: Number(v.rating), comment: String(v.comment ?? "") };
  return survey.rating <= 2 ? { event: "lowRating", assign: { survey } } : { event: "surveyIn", assign: { survey } };
});

export const FollowUp = observe({ watch: ["form:followUp"] }, (d) => {
  const r = d.get("form:followUp") as Request | undefined;
  if (r?.status === "declined") return { event: "followUpDeclined", assign: { status: "declined: follow-up" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision !== "approve") return { event: "followUpDeclined", assign: { status: "declined: follow-up" } };
  return { event: "held", assign: { followUp: { held: true, notes: String(v.comment ?? "") } } };
});

export const Completed = observe({ watch: ["state:visit"] }, () => "completed");
export const Cancelled = observe({ watch: ["state:visit"] }, () => "cancelled");
