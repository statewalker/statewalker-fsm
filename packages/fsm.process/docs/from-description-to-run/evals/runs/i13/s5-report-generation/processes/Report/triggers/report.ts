// Report's triggers. Brief splits the questions (one to eight); Outline checks the agent's outline
// (bounded: three attempts, then checkFailed); the two approval forms map their decision to events,
// asking again when a send-back or a change request says nothing usable; Write joins this round's
// Section children by spawn key.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = {
  status: string;
  answer?: { action: string; value?: Record<string, any>; reason?: string };
};
type Job = { status: string; outcome?: { status?: string; event?: string } };
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };

const MAX_QUESTIONS = 8;
const MAX_TRIES = 3;

function parse(v: unknown): unknown {
  return typeof v === "string" && /^[[{]/.test(v.trim()) ? JSON.parse(v) : v;
}

/** The outline's problems against the brief, as a list (empty: the outline is usable). */
function problemsOf(outline: any, questions: number): string[] {
  const out: string[] = [];
  if (!outline || typeof outline !== "object") return ["outline is not an object with title and sections"];
  if (typeof outline.title !== "string" || !outline.title.trim()) out.push("the outline has no title");
  const sections = Array.isArray(outline.sections) ? outline.sections : [];
  if (sections.length !== questions)
    out.push(`the outline has ${sections.length} sections; the brief has ${questions} questions, one section each`);
  sections.forEach((s: any, i: number) => {
    if (typeof s?.heading !== "string" || !s.heading.trim()) out.push(`section ${i + 1} has no heading`);
    const bullets = Array.isArray(s?.bullets) ? s.bullets.filter((b: unknown) => typeof b === "string" && b.trim()) : [];
    if (bullets.length < 2 || bullets.length > 3)
      out.push(`section ${i + 1} has ${bullets.length} bullet points; it needs two or three`);
  });
  return out;
}

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { abandonedAt: "brief" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = String(v.questions ?? "")
    .split("\n")
    .map((q) => q.replace(/^\s*(?:[-*]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
  if (questions.length === 0 || questions.length > MAX_QUESTIONS)
    return {
      event: "unusable",
      assign: { briefNote: `Give one to eight questions, one per line (you gave ${questions.length}).` },
    };
  return {
    event: "briefed",
    assign: {
      brief: { subject: String(v.subject).trim(), audience: String(v.audience).trim(), questions },
      briefNote: "",
      outlineTries: 0,
      outlineComments: "",
    },
  };
});

export const Outline = observe({ watch: ["var:outline", "var:brief", "var:outlineTries"] }, (d) => {
  const raw = d.get("var:outline");
  const brief = d.get("var:brief") as { questions: string[] } | undefined;
  if (raw === undefined || !brief) return undefined;
  let outline: unknown;
  try {
    outline = parse(raw);
  } catch {
    outline = undefined;
  }
  const problems = problemsOf(outline, brief.questions.length);
  if (problems.length === 0) {
    const o = outline as Plan;
    const plan: Plan = {
      title: o.title.trim(),
      sections: o.sections.map((s) => ({
        heading: s.heading.trim(),
        bullets: s.bullets.filter((b) => typeof b === "string" && b.trim()).map((b) => b.trim()),
      })),
    };
    return { event: "outlined", assign: { plan, outlineTries: 0 } };
  }
  const tries = ((d.get("var:outlineTries") as number | undefined) ?? 0) + 1;
  if (tries >= MAX_TRIES) return { event: "checkFailed", assign: { outlineTries: tries, outlineProblems: problems } };
  return {
    event: "revise",
    facts: { reason: `Check: ${problems.join("; ")}.` },
    assign: { outlineTries: tries },
  };
});

export const ApproveOutline = observe({ watch: ["form:outlineReview", "var:plan"] }, (d) => {
  const r = d.get("form:outlineReview") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { abandonedAt: "outline" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") {
    const plan = d.get("var:plan") as Plan;
    return {
      event: "approve",
      assign: {
        outlineNote: "",
        outlineComments: "",
        round: 1,
        toWrite: plan.sections.map((_, i) => i + 1),
      },
    };
  }
  const comments = String(v.comments ?? "").trim();
  if (!comments)
    return { event: "unclear", assign: { outlineNote: "Say what to change when you send the outline back." } };
  return {
    event: "sendBack",
    facts: { reason: `The requester sent the outline back: ${comments}` },
    assign: { outlineComments: comments, outlineNote: "", outlineTries: 0 },
  };
});

export const Write = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  if (!keys.length) return undefined;
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["var:reviewNotes", "file:/body.md"] }, (d) =>
  Array.isArray(d.get("var:reviewNotes")) && d.get("file:/body.md") ? "collected" : undefined,
);

export const Frame = observe({ watch: ["file:/intro.md", "file:/conclusion.md"] }, (d) => {
  const intro = String(d.get("file:/intro.md") ?? "").trim();
  const conclusion = String(d.get("file:/conclusion.md") ?? "").trim();
  return intro && conclusion ? "framed" : undefined;
});

export const Assemble = observe({ watch: ["var:assembled", "file:/report.md"] }, (d) =>
  d.get("var:assembled") && d.get("file:/report.md") ? "assembled" : undefined,
);

export const FinalApproval = observe({ watch: ["form:finalReview", "var:plan", "var:round"] }, (d) => {
  const r = d.get("form:finalReview") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { abandonedAt: "final" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { status: "approved", finalNote: "" } };
  const plan = d.get("var:plan") as Plan;
  const count = plan.sections.length;
  const named = String(v.sections ?? "")
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const numbers = named.map((s) => Number(s));
  const bad = named.filter((s, i) => !Number.isInteger(numbers[i]) || numbers[i] < 1 || numbers[i] > count);
  const changes = String(v.changes ?? "").trim();
  if (!named.length || bad.length || !changes) {
    const why = !named.length
      ? "Name the sections to change by number."
      : bad.length
        ? `Not a section of the outline: ${bad.join(", ")} (1 to ${count}).`
        : "Say what to change.";
    return { event: "unclear", assign: { finalNote: why } };
  }
  const round = ((d.get("var:round") as number | undefined) ?? 1) + 1;
  return {
    event: "changes",
    assign: {
      toWrite: [...new Set(numbers)].sort((a, b) => a - b),
      changeRequest: changes,
      round,
      finalNote: "",
    },
  };
});
