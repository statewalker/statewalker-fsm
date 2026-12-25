import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status?: string; event?: string } };
type Section = { heading: string; bullets: string[] };
type Outline = { title: string; sections: Section[] };
type Brief = { subject: string; audience: string; questions: string[] };

const MAX_QUESTIONS = 8;
const OUTLINE_TRIES = 3;
const WITHDRAWN = "withdrawn";
const CANCELLED = "cancelled";
const APPROVED = "approved";

const parse = (v: unknown) =>
  typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v;

/** Problems of an outline for a brief, as a list (empty: well-formed). */
function outlineProblems(raw: unknown, brief: Brief | undefined): string[] {
  let o: any;
  try {
    o = parse(raw);
  } catch {
    return ["outline is not valid JSON"];
  }
  const problems: string[] = [];
  if (!o || typeof o !== "object") return ["outline is not an object { title, sections }"];
  if (typeof o.title !== "string" || !o.title.trim()) problems.push("outline has no title");
  const sections = Array.isArray(o.sections) ? o.sections : undefined;
  const n = brief?.questions.length ?? 0;
  if (!sections) return [...problems, "outline.sections is not a list"];
  if (sections.length !== n)
    problems.push(`outline has ${sections.length} sections; the brief has ${n} questions (one section per question)`);
  const seen = new Set<string>();
  sections.forEach((s: any, i: number) => {
    const h = typeof s?.heading === "string" ? s.heading.trim() : "";
    if (!h) problems.push(`section ${i + 1} has no heading`);
    else if (seen.has(h.toLowerCase())) problems.push(`section ${i + 1} repeats the heading "${h}"`);
    seen.add(h.toLowerCase());
    const b = Array.isArray(s?.bullets) ? s.bullets.filter((x: unknown) => typeof x === "string" && x.trim()) : [];
    if (b.length < 2 || b.length > 3)
      problems.push(`section ${i + 1} has ${b.length} bullet points; it needs two or three`);
  });
  return problems;
}

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: WITHDRAWN } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  const subject = String(v.subject ?? "").trim();
  const audience = String(v.audience ?? "").trim();
  const questions = String(v.questions ?? "")
    .split("\n")
    .map((q) => q.trim())
    .filter(Boolean);
  const problems: string[] = [];
  if (!subject) problems.push("Give a subject.");
  if (!audience) problems.push("Give the audience.");
  if (questions.length === 0) problems.push("Give at least one question.");
  if (questions.length > MAX_QUESTIONS)
    problems.push(`Give at most ${MAX_QUESTIONS} questions (you gave ${questions.length}).`);
  if (problems.length) return { event: "unusable", assign: { briefNote: problems.join(" ") } };
  return {
    event: "briefed",
    assign: { brief: { subject, audience, questions }, briefNote: "", outlineTries: 0 },
  };
});

export const Propose = observe({ watch: ["var:outline", "var:brief", "var:outlineTries"] }, (d) => {
  const brief = d.get("var:brief") as Brief | undefined;
  const raw = d.get("var:outline");
  if (raw === undefined) return undefined;
  const problems = outlineProblems(raw, brief);
  if (!problems.length) return { event: "proposed", assign: { plan: parse(raw) as Outline } };
  const tries = ((d.get("var:outlineTries") as number | undefined) ?? 0) + 1;
  if (tries >= OUTLINE_TRIES) return { event: "checkFailed", assign: { outlineTries: tries } };
  return {
    event: "redo",
    facts: { reason: `Check: ${problems.join("; ")}` },
    assign: { outlineTries: tries },
  };
});

export const ApproveOutline = observe({ watch: ["form:outline", "var:plan"] }, (d) => {
  const r = d.get("form:outline") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: CANCELLED } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "approve") {
    const outline = d.get("var:plan") as Outline;
    return {
      event: "outlineApproved",
      assign: { toWrite: outline.sections.map((_, i) => i + 1), round: 1, outlineNote: "" },
    };
  }
  const comment = String(v.comment ?? "").trim();
  if (!comment)
    return {
      event: "unclear",
      assign: { outlineNote: "Say what to change in a comment to send the outline back." },
    };
  return {
    event: "sendBack",
    facts: { reason: comment },
    assign: { outlineComments: comment, outlineNote: "", outlineTries: 0 },
  };
});

export const WriteSections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  return keys.length && keys.every((k) => (d.get(`job:${k}`) as Job | undefined)?.status === "done")
    ? "written"
    : undefined;
});

export const Collect = observe({ watch: ["var:appendix", "file:/body.md"] }, (d) =>
  Array.isArray(d.get("var:appendix")) && d.get("file:/body.md") ? "collected" : undefined,
);

export const Frame = observe({ watch: ["var:introduction", "var:conclusion"] }, (d) => {
  const intro = d.get("var:introduction");
  const concl = d.get("var:conclusion");
  if (intro === undefined || concl === undefined) return undefined;
  const ok = (t: unknown) => typeof t === "string" && t.trim() !== "";
  return ok(intro) && ok(concl) ? "framed" : "failed";
});

export const Assemble = observe({ watch: ["file:/report.md"] }, (d) =>
  d.get("file:/report.md") ? "assembled" : undefined,
);

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export const FinalApproval = observe({ watch: ["form:report", "var:plan", "var:round"] }, (d) => {
  const r = d.get("form:report") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: CANCELLED } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { status: APPROVED, finalNote: "" } };
  const outline = d.get("var:plan") as Outline;
  const names = String(v.sections ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const indexes: number[] = [];
  const unknown: string[] = [];
  for (const name of names) {
    const n = /^\d+$/.test(name) ? Number(name) : 0;
    const i =
      n >= 1 && n <= outline.sections.length
        ? n
        : outline.sections.findIndex((s) => norm(s.heading) === norm(name)) + 1;
    if (i >= 1) {
      if (!indexes.includes(i)) indexes.push(i);
    } else unknown.push(name);
  }
  const comment = String(v.comment ?? "").trim();
  const problems: string[] = [];
  if (!names.length) problems.push("Name the sections to change.");
  if (unknown.length) problems.push(`No section is called: ${unknown.join(", ")}.`);
  if (!comment) problems.push("Say what to change.");
  if (problems.length) return { event: "unclear", assign: { finalNote: problems.join(" ") } };
  const round = ((d.get("var:round") as number | undefined) ?? 1) + 1;
  return {
    event: "changesAsked",
    assign: { toWrite: indexes.sort((a, b) => a - b), round, changeRequest: comment, finalNote: "" },
  };
});
