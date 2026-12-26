// Report's stand-ins, exported under the state's name: they decide only from what the real agent also gets.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];

// Outline: a heading per question. Keyed by the brief as the real agent reads it:
// - a question joining two asks with " and " is split into two sections on the first try (fixed when the check says so);
// - a subject asking for "anything" gets one bullet per section each time (it has nothing to promise): the check's bound;
// - the requester's comments become a third bullet of the first section.
export async function Outline(call: Call) {
  const brief = call.inputs.brief ?? {};
  const questions: string[] = call.inputs.questions ?? [];
  const comments = String(call.inputs.outlineComments ?? "").trim();
  const reason = reasonOf(call.prompt) ?? "";
  const vague = /anything/i.test(String(brief.subject));
  const heading = (q: string) => q.replace(/\?\s*$/, "").trim();
  const sections: any[] = [];
  questions.forEach((q, i) => {
    const bullets = vague ? [`What we know of ${heading(q).toLowerCase()}`] : [`The short answer to: ${q}`, `What it means for ${brief.audience}`];
    if (!reason.startsWith("Check:") && / and /.test(q) && !vague) {
      for (const part of q.split(" and ")) sections.push({ question: i + 1, heading: heading(part), bullets });
    } else sections.push({ question: i + 1, heading: heading(q), bullets: [...bullets] });
  });
  if (comments && sections[0] && !vague) sections[0].bullets = [...sections[0].bullets.slice(0, 2), comments];
  const outline = { title: `${brief.subject}: a report for ${brief.audience}`, sections };
  return { outputs: { outline }, summary: `${sections.length} sections.` };
}

// Introduction and conclusion from the brief and the outline; a subject about "nothing" keeps a heading each time (the bound).
export async function Frame(call: Call) {
  const brief = call.inputs.brief ?? {};
  const plan = call.inputs.outlinePlan ?? { sections: [] };
  const heads = plan.sections.map((s: any) => s.heading).join("; ");
  const stuck = /nothing/i.test(String(brief.subject));
  const top = stuck ? "# Introduction\n\n" : "";
  await call.files.write("/introduction.md", enc(`${top}This report on ${brief.subject} is written for ${brief.audience}. It answers ${plan.sections.length} questions: ${heads}.\n`));
  await call.files.write("/conclusion.md", enc(`Taken together, the sections on ${heads} give ${brief.audience} the answers they asked for on ${brief.subject}.\n`));
  return { outputs: {}, summary: "Framed." };
}
