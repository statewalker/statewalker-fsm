// Onboarding's triggers: one per leaf. Dates: startAt in epoch ms; working days from workingDayMs
// (at the real day length Saturdays and Sundays are skipped).
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Team = { status?: string; assetTag?: string; laptop?: string; deskNumber?: string };

const DAY = 86400000;
const TEAMS = ["it", "facilities", "payroll"];
const FIELDS = ["name", "role", "team", "startDate", "laptop"];
const WITHDRAWN = "withdrawn";

function shiftWorkingDays(t: number, n: number, dayMs: number): number {
  if (dayMs !== DAY) return t + n * dayMs;
  let x = t;
  let left = Math.abs(n);
  while (left > 0) {
    x += n < 0 ? -DAY : DAY;
    const wd = new Date(x).getUTCDay();
    if (wd !== 0 && wd !== 6) left--;
  }
  return x;
}
function readTeam(raw: unknown): Team | undefined {
  const text = typeof raw === "string" ? raw : (raw as { content?: string } | undefined)?.content;
  if (!text) return undefined;
  try {
    return JSON.parse(text) as Team;
  } catch {
    return undefined;
  }
}
function withdrawn(d: { get(k: string): unknown }, id: string): boolean {
  return (d.get(`form:${id}`) as Request | undefined)?.status === "answered";
}
function welcomeProblems(raw: string, desk: string, startTime: string): string[] {
  const text = raw.replace(/\*\*|__/g, "");
  const problems: string[] = [];
  const start = /^\s*Start time:\s*(.+)$/im.exec(text)?.[1] ?? "";
  if (!start.includes(startTime)) problems.push(`welcome.md has no 'Start time:' line naming ${startTime}.`);
  const deskLine = (/^\s*Desk:\s*(.+)$/im.exec(text)?.[1] ?? "").replace(/[`*_]/g, "").trim();
  if (deskLine.toLowerCase() !== desk.trim().toLowerCase()) problems.push(`welcome.md has no 'Desk:' line with the desk number ${desk}.`);
  if (!/^\s*Reception:\s*\S/im.test(text)) problems.push("welcome.md has no 'Reception:' line naming whom to ask for.");
  const schedule = /^#{2,3}\s*First-week schedule\s*$([\s\S]*?)(?=^#{1,3}\s|$(?![\s\S]))/im.exec(text)?.[1] ?? "";
  if (!/^\s*([-*]|\d+\.)\s+\S/m.test(schedule)) problems.push("welcome.md has no '## First-week schedule' section with at least one item.");
  return problems;
}

export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "declined" } };
  return r?.status === "answered" ? { event: "submitted", assign: { request: r.answer?.value ?? {} } } : undefined;
});

export const CheckRequest = observe({ watch: ["var:request", "var:startAtMs"] }, (d) => {
  const req = (d.get("var:request") ?? {}) as Record<string, unknown>;
  const missing = FIELDS.filter((k) => !String(req[k] ?? "").trim());
  const dateMs = Date.parse(String(req.startDate ?? ""));
  if (!missing.includes("startDate") && Number.isNaN(dateMs)) missing.push("startDate (not a valid date)");
  if (missing.length)
    return { event: "incomplete", facts: { reason: `The request is missing: ${missing.join(", ")}.` }, assign: { missing } };
  const override = d.get("var:startAtMs");
  return {
    event: "complete",
    assign: { startAt: typeof override === "number" ? override : dateMs, startDate: String(req.startDate), missing: [] },
  };
});

export const Prepare = observe(
  { watch: ["shared:/teams/it.json", "shared:/teams/facilities.json", "shared:/teams/payroll.json", "clock", "var:startAt", "var:workingDayMs", "form:withdrawPrepare"] },
  (d) => {
    if (withdrawn(d, "withdrawPrepare")) return { event: "cancelled", assign: { status: WITHDRAWN } };
    const teams = TEAMS.map((t) => readTeam(d.get(`shared:/teams/${t}.json`)));
    if (teams.every((t) => t?.status === "confirmed"))
      return { event: "confirmed", assign: { assetTag: teams[0]?.assetTag, laptop: teams[0]?.laptop, deskNumber: teams[1]?.deskNumber } };
    const mark = shiftWorkingDays(d.get("var:startAt") as number, -5, d.get("var:workingDayMs") as number);
    if (d.reached(mark)) return { event: "late", assign: { notConfirmed: TEAMS.filter((_, i) => teams[i]?.status !== "confirmed") } };
    return undefined;
  },
);

export const Escalate = observe({ watch: ["form:escalation", "form:withdrawEscalate", "var:movedStartAtMs"] }, (d) => {
  if (withdrawn(d, "withdrawEscalate")) return { event: "cancelled", assign: { status: WITHDRAWN } };
  const r = d.get("form:escalation") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "headDeclined" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "cancel") return { event: "cancelled", assign: { status: "headCancelled" } };
  const date = String(v.newStartDate ?? "").trim();
  const ms = Date.parse(date);
  if (!date || Number.isNaN(ms)) return { event: "unclear", assign: { note: "To move the start date, give a valid new start date." } };
  const override = d.get("var:movedStartAtMs");
  return { event: "moved", assign: { startAt: typeof override === "number" ? override : ms, startDate: date, note: "" } };
});

export const WriteWelcome = observe(
  { watch: ["file:/welcome.md", "form:withdrawWriteWelcome", "var:deskNumber", "var:startTime", "var:tries"] },
  (d) => {
    if (withdrawn(d, "withdrawWriteWelcome")) return { event: "cancelled", assign: { status: WITHDRAWN } };
    const text = d.get("file:/welcome.md");
    if (typeof text !== "string") return undefined;
    const problems = welcomeProblems(text, String(d.get("var:deskNumber") ?? ""), String(d.get("var:startTime") ?? ""));
    if (!problems.length) return { event: "written", assign: { tries: 0 } };
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    if (tries >= 3) return { event: "checkFailed", assign: { tries, checkNotes: problems } };
    return { event: "fix", facts: { reason: `Check: ${problems.join(" ")}` }, assign: { tries } };
  },
);

export const ReviewWelcome = observe({ watch: ["form:review", "form:withdrawReviewWelcome", "var:rounds"] }, (d) => {
  if (withdrawn(d, "withdrawReviewWelcome")) return { event: "cancelled", assign: { status: WITHDRAWN } };
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "asIs", assign: { reviewAnswer: "declined", remainingChanges: "", note: "" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { reviewAnswer: "approve", note: "" } };
  const changes = String(v.changes ?? "").trim();
  if (!changes) return { event: "unclear", assign: { note: "Say which changes you want, or approve the email." } };
  const rounds = (d.get("var:rounds") as number | undefined) ?? 0;
  if (rounds >= 2) return { event: "asIs", assign: { reviewAnswer: "asIs", remainingChanges: changes, note: "" } };
  return {
    event: "changes",
    facts: { reason: `The hiring manager asked for changes: ${changes}` },
    assign: { feedback: changes, rounds: rounds + 1, reviewAnswer: "changes", note: "" },
  };
});

export const TellManager = observe({ watch: ["file:/manager-notice.md"] }, (d) =>
  d.get("file:/manager-notice.md") ? "told" : undefined,
);

export const Approved = observe({ watch: ["state:visit"] }, () => "ready");

export const AwaitSend = observe({ watch: ["clock", "var:startAt", "var:workingDayMs", "form:withdrawAwaitSend"] }, (d) => {
  if (withdrawn(d, "withdrawAwaitSend")) return { event: "cancelled", assign: { status: WITHDRAWN } };
  const at = shiftWorkingDays(d.get("var:startAt") as number, -3, d.get("var:workingDayMs") as number);
  return d.reached(at) ? "sendTime" : undefined;
});

export const SendWelcome = observe({ watch: ["file:/outbox/welcome.md"] }, (d) =>
  d.get("file:/outbox/welcome.md") ? "sent" : undefined,
);

export const AwaitStart = observe({ watch: ["clock", "var:startAt", "form:withdrawAwaitStart"] }, (d) => {
  if (withdrawn(d, "withdrawAwaitStart")) return { event: "cancelled", assign: { status: WITHDRAWN } };
  return d.reached(d.get("var:startAt") as number) ? "dayOne" : undefined;
});

export const HasBuddy = observe({ watch: ["var:request"] }, (d) => {
  const buddy = String((d.get("var:request") as { buddy?: string } | undefined)?.buddy ?? "").trim();
  return buddy ? { event: "named", assign: { buddy } } : { event: "none", assign: { buddy: "" } };
});

export const AssignBuddy = observe({ watch: ["form:buddy"] }, (d) => {
  const r = d.get("form:buddy") as Request | undefined;
  if (r?.status === "declined") return { event: "skipped", assign: { buddy: "" } };
  return r?.status === "answered" ? { event: "assigned", assign: { buddy: String(r.answer?.value?.buddy ?? "").trim() } } : undefined;
});

export const MeetBuddy = observe({ watch: ["form:meeting"] }, (d) => {
  const r = d.get("form:meeting") as Request | undefined;
  if (r?.status === "declined") return { event: "missed", assign: { buddyMet: false } };
  if (r?.status !== "answered") return undefined;
  return r.answer?.value?.met === true ? { event: "met", assign: { buddyMet: true } } : { event: "missed", assign: { buddyMet: false } };
});

export const AwaitWeekEnd = observe({ watch: ["clock", "var:startAt", "var:workingDayMs"] }, (d) => {
  const at = shiftWorkingDays(d.get("var:startAt") as number, 4, d.get("var:workingDayMs") as number);
  return d.reached(at) ? "weekEnd" : undefined;
});

export const Survey = observe({ watch: ["form:survey"] }, (d) => {
  const r = d.get("form:survey") as Request | undefined;
  if (r?.status === "declined") return { event: "unfinished", assign: { status: "surveyDeclined" } };
  return r?.status === "answered" ? { event: "answered", assign: { survey: r.answer?.value } } : undefined;
});

export const RouteRating = observe({ watch: ["var:survey"] }, (d) => {
  const rating = Number((d.get("var:survey") as { rating?: number } | undefined)?.rating);
  if (!Number.isFinite(rating)) return undefined;
  return rating <= 2 ? { event: "low", assign: { route: "followUp" } } : { event: "fine", assign: { route: "complete" } };
});

export const FollowUp = observe({ watch: ["form:followUp"] }, (d) => {
  const r = d.get("form:followUp") as Request | undefined;
  if (r?.status === "declined") return { event: "unfinished", assign: { status: "followUpDeclined" } };
  return r?.status === "answered" ? { event: "held", assign: { followUp: r.answer?.value?.notes } } : undefined;
});

export const Complete = observe({ watch: ["state:visit"] }, () => "completed");
