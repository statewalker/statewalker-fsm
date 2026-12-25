// Report's triggers: the requester's forms, the checks of the assistant's outline and framing,
// the join over this round's Section children.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Plan = { title: string; sections: { question: number; heading: string; bullets: string[] }[] };

const parse = (v: unknown) =>
  typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v;
const blank = (s: unknown) => typeof s !== "string" || !s.trim();
const HEADING = /^#{1,2}\s/m;

function outlineProblems(raw: unknown, questions: string[]): string[] {
  let o: any;
  try {
    o = parse(raw);
  } catch {
    return ["outline is not JSON"];
  }
  if (!o || typeof o !== "object") return ["outline is missing"];
  const out: string[] = [];
  if (blank(o.title)) out.push("the outline has no title");
  const sections = Array.isArray(o.sections) ? o.sections : [];
  if (sections.length !== questions.length)
    out.push(`the outline has ${sections.length} sections for ${questions.length} questions`);
  sections.forEach((s: any, i: number) => {
    if (Number(s?.question) !== i + 1) out.push(`section ${i + 1} does not name question ${i + 1}`);
    if (blank(s?.heading)) out.push(`section ${i + 1} has no heading`);
    const bullets = Array.isArray(s?.bullets) ? s.bullets.filter((b: unknown) => !blank(b)) : [];
    if (bullets.length < 2 || bullets.length > 3 || bullets.length !== (s?.bullets?.length ?? 0))
      out.push(`section ${i + 1} has ${s?.bullets?.length ?? 0} bullet points, not two or three`);
  });
  return out;
}

function planOf(raw: unknown): Plan {
  const o = parse(raw) as Plan;
  return {
    title: o.title.trim(),
    sections: o.sections.map((s, i) => ({
      question: i + 1,
      heading: s.heading.trim(),
      bullets: s.bullets.map((b) => b.trim()),
    })),
  };
}

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { cancelledAt: "brief" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const subject = String(v.subject ?? "").trim();
  const audience = String(v.audience ?? "").trim();
  const questions = String(v.questions ?? "")
    .split("\n")
    .map((q) => q.trim())
    .filter(Boolean);
  if (!subject || !audience || questions.length < 1 || questions.length > 8)
    return {
      event: "unusable",
      assign: {
        briefNote: `Give a subject, an audience and one to eight questions, one per line (got ${questions.length}).`,
      },
    };
  return { event: "briefed", assign: { brief: { subject, audience, questions }, briefNote: "" } };
});

export const Outline = observe({ watch: ["var:outline", "var:brief", "var:outlineTries"] }, (d) => {
  const questions = ((d.get("var:brief") as { questions?: string[] } | undefined)?.questions ?? []);
  const raw = d.get("var:outline");
  if (raw === undefined) return undefined;
  const problems = outlineProblems(raw, questions);
  const tries = (d.get("var:outlineTries") as number | undefined) ?? 0;
  if (problems.length && tries >= 2) return { event: "checkFailed", assign: { outlineTries: tries + 1 } };
  if (problems.length)
    return {
      event: "recheck",
      facts: { reason: `Check: ${problems.join("; ")}.` },
      assign: { outlineTries: tries + 1 },
    };
  return { event: "outlined", assign: { outlinePlan: planOf(raw), outlineTries: 0 } };
});

export const OutlineReview = observe({ watch: ["form:outlineReview"] }, (d) => {
  const r = d.get("form:outlineReview") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { cancelledAt: "outline" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "outlineApproved", assign: { reviewNote: "" } };
  const comments = String(v.comments ?? "").trim();
  if (!comments)
    return { event: "unclear", assign: { reviewNote: "Say what to change in the outline to send it back." } };
  return { event: "sendBack", facts: { reason: comments }, assign: { outlineComments: comments, reviewNote: "" } };
});

export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done" && j.outcome?.status !== "failed")
    ? "written"
    : undefined;
});

export const Incomplete = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  // A failed child's job reads { status: "done", outcome: { status: "failed" } }.
  const failedJob = (j: Job | undefined) => j?.status === "failed" || j?.outcome?.status === "failed";
  const missing = keys.filter((k) => failedJob(d.get(`job:${k}`) as Job | undefined));
  return { event: "abandoned", assign: { missing } };
});

export const Gather = observe({ watch: ["var:gathered"] }, (d) => (d.get("var:gathered") ? "gathered" : undefined));

export const Frame = observe(
  { watch: ["file:/intro.md", "file:/conclusion.md", "var:frameTries"] },
  (d) => {
    const intro = d.get("file:/intro.md") as string | undefined;
    const conclusion = d.get("file:/conclusion.md") as string | undefined;
    const problems: string[] = [];
    if (blank(intro)) problems.push("intro.md is blank");
    else if (HEADING.test(intro as string)) problems.push("intro.md has a heading of level one or two");
    if (blank(conclusion)) problems.push("conclusion.md is blank");
    else if (HEADING.test(conclusion as string)) problems.push("conclusion.md has a heading of level one or two");
    const tries = (d.get("var:frameTries") as number | undefined) ?? 0;
    if (problems.length && tries >= 2) return { event: "checkFailed", assign: { frameTries: tries + 1 } };
    if (problems.length)
      return { event: "recheck", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { frameTries: tries + 1 } };
    return { event: "framed", assign: { frameTries: 0 } };
  },
);

export const Assemble = observe({ watch: ["var:assembled"] }, (d) => (d.get("var:assembled") ? "assembled" : undefined));

export const FinalApproval = observe({ watch: ["form:finalReview", "var:outlinePlan"] }, (d) => {
  const r = d.get("form:finalReview") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { cancelledAt: "final" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalDecision: "approve", finalNote: "" } };
  const plan = d.get("var:outlinePlan") as Plan;
  const tokens = String(v.sections ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const numbers: number[] = [];
  const unknown: string[] = [];
  for (const t of tokens) {
    const n = /^\d+$/.test(t) ? Number(t) : 0;
    const byHeading = plan.sections.find((s) => s.heading.toLowerCase() === t.toLowerCase());
    if (n >= 1 && n <= plan.sections.length) numbers.push(n);
    else if (byHeading) numbers.push(byHeading.question);
    else unknown.push(t);
  }
  const comments = String(v.comments ?? "").trim();
  if (!numbers.length || unknown.length || !comments)
    return {
      event: "unclear",
      assign: {
        finalNote: `Name sections 1 to ${plan.sections.length} (or their headings) and say what to change${unknown.length ? `; not in the outline: ${unknown.join(", ")}` : ""}.`,
      },
    };
  const redo = [...new Set(numbers)].sort((a, b) => a - b);
  return {
    event: "changes",
    facts: { reason: comments },
    assign: { finalDecision: "changes", redo, changeRequest: comments, finalNote: "" },
  };
});
