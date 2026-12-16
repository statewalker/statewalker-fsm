// The Onboarding process's triggers. Deadlines count working days back from the start date: with
// the default dayMs (one day) Monday to Friday, with a shorter test dayMs plain multiples of it.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status?: string; event?: string } };

const DAY = 86400000;
const REQUIRED = ["name", "role", "team", "startDate", "laptop"];
const TEAMS = ["it", "facilities", "payroll"];

function workingDaysBefore(t: number, n: number, dayMs: number): number {
  if (dayMs !== DAY) return t - n * dayMs;
  let at = t;
  let left = n;
  while (left > 0) {
    at -= DAY;
    const w = new Date(at).getDay();
    if (w !== 0 && w !== 6) left -= 1;
  }
  return at;
}

function sharedJson(v: unknown): Record<string, any> | undefined {
  const text = typeof v === "string" ? v : (v as { content?: string } | undefined)?.content;
  if (!text) return undefined;
  try { return JSON.parse(text); } catch { return undefined; }
}

function blank(v: unknown): boolean {
  return v === undefined || v === null || String(v).trim() === "";
}

// --- Preparation ---

export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "withdrawn", assign: { status: "declined:request" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const missing = REQUIRED.filter((k) => blank(v[k]));
  if (missing.length) return { event: "incomplete", assign: { request: v, requestNote: `Missing: ${missing.join(", ")}.` } };
  return { event: "submitted", assign: { request: v, startDate: v.startDate, requestNote: "" } };
});

export const Prepare = observe(
  { watch: ["form:withdrawPrep", "job:*", "var:pending", "clock", "var:startDate", "var:dayMs",
    "shared:/teams/it.json", "shared:/teams/facilities.json"] },
  (d) => {
    const w = d.get("form:withdrawPrep") as Request | undefined;
    if (w?.status === "answered") return { event: "withdrawn", assign: { status: "withdrawn" } };
    const keys = (d.get("var:pending") as string[] | undefined) ?? [];
    if (!keys.length) return undefined;
    const jobs = keys.map((k) => [k, d.get(`job:${k}`) as Job | undefined] as const);
    const declined = jobs.find(([, j]) => j?.status === "done" && j.outcome?.event === "declined");
    if (declined) return { event: "teamDeclined", assign: { status: `teamDeclined:${declined[0]}` } };
    const done = jobs.filter(([, j]) => j?.status === "done" && j.outcome?.event === "confirmed").map(([k]) => k);
    if (done.length === keys.length) {
      const it = sharedJson(d.get("shared:/teams/it.json"));
      const fac = sharedJson(d.get("shared:/teams/facilities.json"));
      if (!it || !fac) return undefined;
      return { event: "confirmed", assign: { deskNumber: fac.deskNumber, assetTag: it.assetTag, unconfirmed: [], tries: 0, changeRounds: 0 } };
    }
    const start = d.get("var:startDate") as number;
    const dayMs = (d.get("var:dayMs") as number | undefined) ?? DAY;
    if (d.reached(workingDaysBefore(start, 5, dayMs))) {
      return { event: "late", assign: { unconfirmed: TEAMS.filter((t) => !done.includes(t)) } };
    }
    return undefined;
  },
);

export const Escalate = observe({ watch: ["form:escalation", "clock", "var:dayMs"] }, (d) => {
  const r = d.get("form:escalation") as Request | undefined;
  if (r?.status === "declined") return { event: "cancel", assign: { status: "declined:escalation" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "cancel") return { event: "cancel", assign: { status: "cancelledByHead" } };
  const next = v.newStartDate as number | undefined;
  const dayMs = (d.get("var:dayMs") as number | undefined) ?? DAY;
  if (typeof next !== "number" || d.reached(workingDaysBefore(next, 5, dayMs))) {
    return { event: "unusable", assign: { escalationNote: "Give a new start date more than five working days ahead." } };
  }
  return { event: "moved", assign: { startDate: next, escalationNote: "" } };
});

export const Draft = observe(
  { watch: ["file:/welcome.md", "var:request", "var:deskNumber", "var:startTime", "var:tries"] },
  (d) => {
    const text = d.get("file:/welcome.md") as string | undefined;
    if (text === undefined) return undefined;
    const plain = text.replace(/[*_`]/g, "");
    const req = (d.get("var:request") as Record<string, any> | undefined) ?? {};
    const line = (label: string) => new RegExp(`^\\s*(?:-\\s*)?${label}:\\s*(.+)$`, "mi").exec(plain)?.[1] ?? "";
    const problems: string[] = [];
    if (!line("Start time").includes(String(d.get("var:startTime") ?? ""))) problems.push("a line 'Start time: <the start time>'");
    if (!line("Desk").includes(String(d.get("var:deskNumber") ?? ""))) problems.push("a line 'Desk: <the desk number>'");
    if (!line("At reception, ask for").includes(String(req.managerName ?? ""))) problems.push("a line 'At reception, ask for: <the hiring manager>'");
    if (!/^##\s+First week\s*$/mi.test(plain)) problems.push("a heading '## First week' with the schedule");
    if (!problems.length) return "drafted";
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    if (tries >= 3) return { event: "checkFailed", assign: { tries, draftProblems: problems } };
    return { event: "incomplete", assign: { tries }, facts: { reason: `welcome.md lacks ${problems.join("; ")}.` } };
  },
);

export const Review = observe({ watch: ["form:review", "var:changeRounds"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "withdrawn", assign: { status: "declined:review" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { review: v, reviewNote: "", sentAsIs: false } };
  const changes = String(v.changes ?? "").trim();
  if (!changes) return { event: "unclear", assign: { reviewNote: "Say what to change." } };
  const rounds = (d.get("var:changeRounds") as number | undefined) ?? 0;
  if (rounds >= 2) return { event: "limit", assign: { review: v, reviewNote: "", sentAsIs: true } };
  return { event: "changes", assign: { review: v, feedback: changes, changeRounds: rounds + 1, tries: 0, reviewNote: "" }, facts: { reason: changes } };
});

export const AwaitSend = observe({ watch: ["form:withdrawSend", "clock", "var:startDate", "var:dayMs"] }, (d) => {
  if ((d.get("form:withdrawSend") as Request | undefined)?.status === "answered") return { event: "withdrawn", assign: { status: "withdrawn" } };
  const dayMs = (d.get("var:dayMs") as number | undefined) ?? DAY;
  return d.reached(workingDaysBefore(d.get("var:startDate") as number, 3, dayMs)) ? "due" : undefined;
});

export const Send = observe({ watch: ["var:welcomeSent"] }, (d) => (d.get("var:welcomeSent") ? "sent" : undefined));

export const AwaitStart = observe({ watch: ["form:withdrawStart", "clock", "var:startDate"] }, (d) => {
  if ((d.get("form:withdrawStart") as Request | undefined)?.status === "answered") return { event: "withdrawn", assign: { status: "withdrawn" } };
  return d.reached(d.get("var:startDate") as number) ? "started" : undefined;
});

export const Cancel = observe({ watch: ["state:visit"] }, () => "cancelled");

// --- First week ---

export const BuddyCheck = observe({ watch: ["var:request"] }, (d) => {
  const buddy = String((d.get("var:request") as Record<string, any> | undefined)?.buddy ?? "").trim();
  return buddy ? { event: "named", assign: { buddy } } : "none";
});

export const AssignBuddy = observe({ watch: ["form:buddy"] }, (d) => {
  const r = d.get("form:buddy") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "declined:buddy" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  return v ? { event: "assigned", assign: { buddy: v.buddy } } : undefined;
});

export const MeetBuddy = observe({ watch: ["form:meeting", "var:buddy"] }, (d) => {
  const r = d.get("form:meeting") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "declined:meeting" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve" ? { event: "met", assign: { met: d.get("var:buddy") } } : { event: "abandoned", assign: { status: "declined:meeting" } };
});

export const Survey = observe({ watch: ["form:survey"] }, (d) => {
  const r = d.get("form:survey") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "declined:survey" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.rating > 5) return { event: "outOfRange", assign: { surveyNote: "The rating goes from 1 to 5." } };
  return { event: "answered", assign: { survey: v, surveyNote: "" } };
});

export const FollowupCheck = observe({ watch: ["var:survey"] }, (d) => {
  const rating = (d.get("var:survey") as { rating?: number } | undefined)?.rating;
  if (rating === undefined) return undefined;
  return rating <= 2 ? { event: "low", assign: { route: "low" } } : { event: "fine", assign: { route: "fine" } };
});

export const HoldFollowup = observe({ watch: ["form:followup"] }, (d) => {
  const r = d.get("form:followup") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "declined:followup" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  return v ? { event: "held", assign: { followup: v } } : undefined;
});

export const Complete = observe({ watch: ["var:survey", "var:followup"] }, (d) => {
  const survey = d.get("var:survey") as { rating?: number } | undefined;
  if (survey?.rating === undefined) return undefined;
  const followup = d.get("var:followup") as { heldOn?: string } | undefined;
  return survey.rating > 2 || followup?.heldOn ? "completed" : undefined;
});
