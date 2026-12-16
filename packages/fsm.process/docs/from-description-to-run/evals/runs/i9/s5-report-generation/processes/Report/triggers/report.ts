import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };
type Brief = { subject: string; audience: string; questions: string[] };

const MAX_QUESTIONS = 8;
const OUTLINE_TRIES = 3;

// The requester's brief: subject, audience, 1–8 questions (one per line). Declined: withdrawn.
export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "withdrawn" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = String(v.questions ?? "")
    .split("\n")
    .map((q: string) => q.trim())
    .filter(Boolean);
  const subject = String(v.subject ?? "").trim();
  const audience = String(v.audience ?? "").trim();
  if (!subject || !audience)
    return { event: "unusable", assign: { briefNote: "Give a subject and an audience (not only spaces)." } };
  if (questions.length < 1 || questions.length > MAX_QUESTIONS)
    return {
      event: "unusable",
      assign: {
        briefNote: `Give between one and eight questions, one per line (you gave ${questions.length}).`,
      },
    };
  return {
    event: "briefed",
    assign: { brief: { subject, audience, questions }, briefNote: "", outlineTries: 0 },
  };
});

// The outline agent's result: a title, one section per question, each with a heading and 2–3 bullets.
export const Outline = observe(
  { watch: ["var:outline", "var:brief", "var:outlineTries", "file:/outline.md"] },
  (d) => {
    const raw = d.get("var:outline");
    const brief = d.get("var:brief") as Brief | undefined;
    if (raw === undefined || !brief) return undefined;
    const tries = ((d.get("var:outlineTries") as number | undefined) ?? 0) + 1;
    let plan: Plan | undefined;
    try {
      plan = typeof raw === "string" ? JSON.parse(raw) : (raw as Plan);
    } catch {
      plan = undefined;
    }
    const problems: string[] = [];
    if (!plan || typeof plan !== "object") problems.push("outline is not an object with title and sections");
    else {
      if (!String(plan.title ?? "").trim()) problems.push("the outline has no title");
      const sections = Array.isArray(plan.sections) ? plan.sections : [];
      if (sections.length !== brief.questions.length)
        problems.push(
          `the outline has ${sections.length} sections for ${brief.questions.length} questions: one section per question`,
        );
      sections.forEach((s, i) => {
        if (!String(s?.heading ?? "").trim()) problems.push(`section ${i + 1} has no heading`);
        const n = Array.isArray(s?.bullets) ? s.bullets.filter((b) => String(b).trim()).length : 0;
        if (n < 2 || n > 3) problems.push(`section ${i + 1} has ${n} bullet points, not two or three`);
      });
    }
    if (!d.get("file:/outline.md")) problems.push("outline.md is missing");
    if (problems.length) {
      if (tries >= OUTLINE_TRIES) return { event: "failed", assign: { outlineTries: tries } };
      return {
        event: "incomplete",
        facts: { reason: `The outline is incomplete: ${problems.join("; ")}.` },
        assign: { outlineTries: tries },
      };
    }
    const clean: Plan = {
      title: String(plan!.title).trim(),
      sections: plan!.sections.map((s) => ({
        heading: String(s.heading).trim(),
        bullets: s.bullets.map((b) => String(b).trim()).filter(Boolean),
      })),
    };
    return { event: "drafted", assign: { plan: clean, outlineTries: 0 } };
  },
);

// The requester approves, sends back with comments, or cancels (declines).
export const ApproveOutline = observe({ watch: ["form:outlineReview"] }, (d) => {
  const r = d.get("form:outlineReview") as Request | undefined;
  if (r?.status === "declined")
    return { event: "abandoned", assign: { status: "cancelledAtOutline" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { outlineNote: "" } };
  const comments = String(v.comments ?? "").trim();
  if (!comments)
    return { event: "unclear", assign: { outlineNote: "Say what to change in the outline (comments are needed to send it back)." } };
  return {
    event: "sendBack",
    facts: { reason: `The requester sent the outline back: ${comments}` },
    assign: { outlineComments: comments, outlineNote: "", outlineTries: 0 },
  };
});

// The join: every spawn key of this round done.
export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["var:sections", "var:plan"] }, (d) => {
  const sections = d.get("var:sections") as unknown[] | undefined;
  const plan = d.get("var:plan") as Plan | undefined;
  return sections && plan && sections.length === plan.sections.length ? "collected" : undefined;
});

export const Frame = observe({ watch: ["file:/intro.md", "file:/conclusion.md"] }, (d) => {
  const intro = String(d.get("file:/intro.md") ?? "").trim();
  const conclusion = String(d.get("file:/conclusion.md") ?? "").trim();
  return intro && conclusion ? "framed" : "failed";
});

export const Assemble = observe({ watch: ["file:/report.md"] }, (d) =>
  d.get("file:/report.md") ? "assembled" : undefined,
);

// Approve, changes to named sections (numbers or headings), or cancel (decline).
export const FinalApproval = observe({ watch: ["form:final", "var:plan"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "cancelledAtFinal" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  const plan = d.get("var:plan") as Plan | undefined;
  if (!v || !plan) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { status: "approved", finalNote: "" } };
  const names = String(v.sections ?? "")
    .split(/[,\n]/)
    .map((s: string) => s.trim())
    .filter(Boolean);
  const changes = String(v.changes ?? "").trim();
  const picked: number[] = [];
  const unknown: string[] = [];
  for (const name of names) {
    const n = Number(name);
    const byNumber = Number.isInteger(n) && n >= 1 && n <= plan.sections.length ? n : 0;
    const byHeading =
      plan.sections.findIndex((s) => s.heading.toLowerCase() === name.toLowerCase()) + 1;
    const i = byNumber || byHeading;
    if (i) {
      if (!picked.includes(i)) picked.push(i);
    } else unknown.push(name);
  }
  if (!picked.length || unknown.length || !changes) {
    const why = [
      !names.length ? "name the sections to change" : "",
      unknown.length ? `no section is called ${unknown.join(", ")} (use 1 to ${plan.sections.length} or a heading)` : "",
      !changes ? "say what to change" : "",
    ].filter(Boolean);
    return { event: "unclear", assign: { finalNote: `To ask for changes, ${why.join("; ")}.` } };
  }
  picked.sort((a, b) => a - b);
  return {
    event: "changes",
    facts: { reason: `The requester asked for changes to sections ${picked.join(", ")}: ${changes}` },
    assign: { toWrite: picked, changeRequest: changes, finalNote: "" },
  };
});
