// Report's triggers: the requester's three forms, the outline's shape check (bounded), the join
// over this round's Section children, and the code states.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };

const parse = (v: unknown) =>
  typeof v === "string" && /^[[{]/.test(v.trim()) ? JSON.parse(v) : v;

// The questions, one per non-blank line.
function splitQuestions(text: unknown): string[] {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((q) => q.replace(/^\s*(?:[-*]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

// What is wrong with an outline, as a list (empty when it has its shape).
function outlineProblems(plan: any, count: number): string[] {
  const problems: string[] = [];
  if (!plan || typeof plan !== "object") return ["the outline variable is not an object with title and sections"];
  if (!String(plan.title ?? "").trim()) problems.push("the outline has no title");
  const sections = Array.isArray(plan.sections) ? plan.sections : [];
  if (sections.length !== count)
    problems.push(`the outline has ${sections.length} sections; the brief has ${count} questions, one section each`);
  sections.forEach((s: any, i: number) => {
    if (!String(s?.heading ?? "").trim()) problems.push(`section ${i + 1} has no heading`);
    const bullets = Array.isArray(s?.bullets) ? s.bullets.filter((b: unknown) => String(b ?? "").trim()) : [];
    if (bullets.length < 2 || bullets.length > 3)
      problems.push(`section ${i + 1} has ${bullets.length} bullet points; it needs two or three`);
  });
  return problems;
}

function sectionNumbers(text: unknown, count: number): number[] {
  const nums = String(text ?? "")
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((n) => Number(n));
  if (!nums.length || nums.some((n) => !Number.isInteger(n) || n < 1 || n > count)) return [];
  return [...new Set(nums)].sort((a, b) => a - b);
}

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "withdrawn" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = splitQuestions(v.questions);
  if (!String(v.subject ?? "").trim() || !String(v.audience ?? "").trim())
    return { event: "unusable", assign: { briefNote: "Give a subject and an audience." } };
  if (questions.length < 1 || questions.length > 8)
    return {
      event: "unusable",
      assign: { briefNote: `Give one to eight questions, one per line (you gave ${questions.length}).` },
    };
  return {
    event: "briefed",
    assign: { brief: v, questionList: questions, briefNote: "", outlineTries: 0 },
  };
});

export const DraftOutline = observe(
  { watch: ["var:outline", "file:/outline.md", "var:questionList", "var:outlineTries"] },
  (d) => {
    const raw = d.get("var:outline");
    const md = d.get("file:/outline.md") as string | undefined;
    if (raw === undefined || !md) return undefined;
    const count = ((d.get("var:questionList") as string[] | undefined) ?? []).length;
    let plan: any;
    try {
      plan = parse(raw);
    } catch {
      plan = undefined;
    }
    const problems = outlineProblems(plan, count);
    if (!problems.length) {
      const clean: Plan = {
        title: String(plan.title).trim(),
        sections: plan.sections.map((s: any) => ({
          heading: String(s.heading).trim(),
          bullets: s.bullets.map((b: unknown) => String(b).trim()).filter(Boolean),
        })),
      };
      return { event: "outlined", assign: { outlinePlan: clean, outlineTries: 0 } };
    }
    const tries = ((d.get("var:outlineTries") as number | undefined) ?? 0) + 1;
    const reason = `The outline does not have its shape: ${problems.join("; ")}.`;
    if (tries >= 3) return { event: "checkFailed", facts: { reason }, assign: { outlineTries: tries } };
    return { event: "redo", facts: { reason }, assign: { outlineTries: tries } };
  },
);

export const ApproveOutline = observe({ watch: ["form:outline"] }, (d) => {
  const r = d.get("form:outline") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "cancelledAtOutline" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve")
    return { event: "approve", assign: { outlineDecision: "approve", outlineNote: "" } };
  const comments = String(v.comments ?? "").trim();
  if (!comments)
    return { event: "unclear", assign: { outlineNote: "Say what to change in the outline before sending it back." } };
  return {
    event: "sendBack",
    facts: { reason: comments },
    assign: { outlineComments: comments, outlineNote: "", outlineTries: 0 },
  };
});

// The join: every spawn key of this round done. A failed child arrives first as childFailed.
export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["var:sectionTexts"] }, (d) =>
  Array.isArray(d.get("var:sectionTexts")) ? "collected" : undefined,
);

export const Frame = observe({ watch: ["file:/introduction.md", "file:/conclusion.md"] }, (d) => {
  const intro = String(d.get("file:/introduction.md") ?? "").trim();
  const outro = String(d.get("file:/conclusion.md") ?? "").trim();
  return intro && outro ? "framed" : undefined;
});

export const Compose = observe({ watch: ["file:/report.md"] }, (d) =>
  d.get("file:/report.md") ? "composed" : undefined,
);

export const FinalApproval = observe({ watch: ["form:final", "var:outlinePlan"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "cancelledAtFinal" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { status: "approved", finalNote: "" } };
  const count = ((d.get("var:outlinePlan") as Plan | undefined)?.sections ?? []).length;
  const slots = sectionNumbers(v.sections, count);
  const comments = String(v.comments ?? "").trim();
  if (!slots.length || !comments)
    return {
      event: "unclear",
      assign: {
        finalNote: `Name the sections to change by number (1 to ${count}, comma-separated) and say what to change.`,
      },
    };
  return {
    event: "changes",
    facts: { reason: comments },
    assign: { redo: slots, changeRequest: comments, finalNote: "" },
  };
});
