// Report's stand-ins: the assistant's outline (Propose) and the introduction and conclusion (Frame).
// Judgments keyed by the brief's subject: an outline that is malformed once, or always.
type Call = { prompt: string; inputs: Record<string, any> };

const MALFORMED_ONCE = new Set(["Legacy batch jobs"]);
const MALFORMED_ALWAYS = new Set(["Everything about everything"]);

const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const headingOf = (q: string) => q.replace(/[?.!]+$/, "").trim();

export function Propose(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const reason = reasonOf(call.prompt);
  const comments: string | undefined = call.inputs.outlineComments;
  const previous = call.inputs.outline as { title: string; sections: { heading: string; bullets: string[] }[] } | undefined;
  const checkReason = reason?.startsWith("Check:");
  const broken = MALFORMED_ALWAYS.has(brief.subject) || (MALFORMED_ONCE.has(brief.subject) && !checkReason);
  const sections = brief.questions.map((q) => ({
    heading: headingOf(q),
    bullets: broken
      ? [`The answer to "${q}" for ${brief.audience}`]
      : [`The answer to "${q}" for ${brief.audience}`, `The facts behind that answer`],
  }));
  let title = `${brief.subject}: a technical report`;
  if (comments && previous && !checkReason) {
    // A revision for the requester's comments: keep the previous outline, record the change.
    title = previous.title;
    const first = previous.sections[0];
    const again = first?.bullets.some((b) => b.includes(comments));
    sections[0] = {
      heading: first?.heading ?? sections[0].heading,
      bullets: [...sections[0].bullets.slice(0, 2), again ? `As asked again: ${comments}` : `Also: ${comments}`],
    };
  }
  return { outputs: { outline: { title, sections } }, summary: broken ? "malformed outline" : "outline" };
}

export async function Frame(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const outline = call.inputs.plan as { title: string; sections: { heading: string }[] };
  return {
    outputs: {
      introduction: `This report on ${brief.subject} is written for ${brief.audience}. It answers ${brief.questions.length} questions, one section each.`,
      conclusion: `The sections cover ${outline.sections.map((s) => s.heading.toLowerCase()).join("; ")}.`,
    },
    summary: "framed",
  };
}
