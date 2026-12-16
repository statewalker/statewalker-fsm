// The Report process's triggers.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Outline = { title?: unknown; sections?: Array<{ heading?: unknown; bullets?: unknown }> };

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { abandonedAt: "brief" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = String(v.questions ?? "")
    .split("\n")
    .map((q: string) => q.trim())
    .filter(Boolean);
  if (questions.length < 1 || questions.length > 8)
    return {
      event: "unusable",
      facts: { reason: `The brief has ${questions.length} questions; give one to eight, one per line.` },
    };
  return {
    event: "given",
    assign: { brief: { subject: v.subject, audience: v.audience, questions }, outlineTries: 0 },
  };
});

export const Outline = observe({ watch: ["var:outline", "var:brief", "var:outlineTries"] }, (d) => {
  const raw = d.get("var:outline") as Outline | string | undefined;
  const brief = d.get("var:brief") as { questions: string[] } | undefined;
  const tries = (d.get("var:outlineTries") as number | undefined) ?? 0;
  let outline: Outline | undefined;
  try {
    outline = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    outline = undefined;
  }
  const want = brief?.questions.length ?? 0;
  const sections = Array.isArray(outline?.sections) ? outline.sections : [];
  const problems: string[] = [];
  if (!outline || typeof outline.title !== "string" || !outline.title.trim()) problems.push("the outline has no title");
  if (sections.length !== want) problems.push(`the outline has ${sections.length} sections for ${want} questions`);
  sections.forEach((s, i) => {
    const bullets = Array.isArray(s.bullets) ? s.bullets.filter((b) => typeof b === "string" && b.trim()) : [];
    if (typeof s.heading !== "string" || !s.heading.trim()) problems.push(`section ${i + 1} has no heading`);
    if (bullets.length < 2 || bullets.length > 3) problems.push(`section ${i + 1} has ${bullets.length} bullets, not two or three`);
  });
  if (!problems.length) return { event: "outlined", assign: { outlineTries: 0 } };
  if (tries + 1 >= 3) return "failed";
  return { event: "malformed", facts: { reason: `In the previous outline ${problems.join("; ")}.` }, assign: { outlineTries: tries + 1 } };
});

export const ApproveOutline = observe({ watch: ["form:outlineReview"] }, (d) => {
  const r = d.get("form:outlineReview") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { abandonedAt: "outline", outlineNote: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { outlineDecision: "approve", outlineNote: "" } };
  const comments = String(v.comments ?? "").trim();
  if (!comments) return { event: "unclear", assign: { outlineNote: "Say what to change in the outline." } };
  return {
    event: "sendBack",
    facts: { reason: comments },
    assign: { outlineDecision: "sendBack", outlineComments: comments, outlineNote: "", outlineTries: 0 },
  };
});

export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  if (!keys.length || !jobs.every((j) => j?.status === "done" || j?.status === "failed")) return undefined;
  return jobs.every((j) => j?.outcome?.event === "published") ? "written" : "failed";
});

export const Collect = observe({ watch: ["var:collected"] }, (d) => (d.get("var:collected") ? "collected" : undefined));

export const Frame = observe({ watch: ["file:/intro.md", "file:/conclusion.md"] }, (d) => {
  const ok = (t: unknown) => typeof t === "string" && t.trim() !== "" && !/^\s*#/m.test(t);
  return ok(d.get("file:/intro.md")) && ok(d.get("file:/conclusion.md")) ? "framed" : "failed";
});

export const Compose = observe({ watch: ["var:composed"] }, (d) => (d.get("var:composed") ? "composed" : undefined));

export const FinalApproval = observe({ watch: ["form:final", "var:outline"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { abandonedAt: "final", finalNote: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalDecision: "approve", finalNote: "" } };
  const o = d.get("var:outline") as Outline | string | undefined;
  const count = ((typeof o === "string" ? JSON.parse(o) : o)?.sections ?? []).length;
  const named = String(v.sections ?? "")
    .split(/[,\s]+/)
    .filter(Boolean);
  const nums = named.map(Number);
  const comments = String(v.comments ?? "").trim();
  if (!nums.length || nums.some((n) => !Number.isInteger(n) || n < 1 || n > count) || !comments)
    return {
      event: "unclear",
      assign: { finalNote: `Name sections by number (1 to ${count}) and say what to change.` },
    };
  const redo = [...new Set(nums)].sort((a, b) => a - b);
  return {
    event: "changes",
    facts: { reason: comments },
    assign: { finalDecision: "changes", redo, changeRequest: comments, finalNote: "" },
  };
});
