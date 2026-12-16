// Stand-ins for Report's agent states (Outline, Frame), played when no agent CLI runs.
// Their judgments are keyed by the inputs the real agent also reads:
// - a revision whose comments ask for "the cost of each option" first adds it as a fourth bullet
//   (breaking the two-to-three rule), then merges it once the check sends the outline back;
// - the subject "Perpetual motion engines" always gets an outline with an extra section.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];

const OVERREACHING_COMMENTS = ["the cost of each option"];
const ALWAYS_EXTRA_SECTION = ["Perpetual motion engines"];

export async function Outline(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const comments = String(call.inputs.outlineComments ?? "").trim();
  const reason = /## How the previous visit ended\n\n([\s\S]*)/.exec(call.prompt)?.[1] ?? "";
  const ruleBroken = /^The outline/.test(reason.trim());
  const sections = brief.questions.map((q) => {
    const heading = q.replace(/[?.!]+$/, "").trim();
    return { heading, bullets: [`The answer to: ${heading}`, `What it means for ${brief.audience}`] };
  });
  let title = `${brief.subject}: a technical report`;
  if (comments) {
    title = `${brief.subject}: a technical report (revised)`;
    const overreach = OVERREACHING_COMMENTS.some((k) => comments.toLowerCase().includes(k)) && !ruleBroken;
    if (overreach) {
      sections[0].bullets.push(`As the requester asked: ${comments}`, "Worked examples");
    } else {
      sections[0].bullets.push(`As the requester asked: ${comments}`);
    }
  }
  if (ALWAYS_EXTRA_SECTION.includes(brief.subject))
    sections.push({ heading: "History", bullets: ["Early attempts", "Why they failed"] });
  const md = [`# ${title}`, ...sections.map((s, i) => `## ${i + 1}. ${s.heading}\n\n${s.bullets.map((b) => `- ${b}`).join("\n")}`)].join("\n\n");
  await call.files.write("/outline.md", enc(`${md}\n`));
  return { outputs: { outline: { title, sections } }, summary: `Outline with ${sections.length} sections.` };
}

export async function Frame(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const plan = call.inputs.plan as { title: string; sections: { heading: string }[] };
  const list = plan.sections.map((s, i) => `(${i + 1}) ${s.heading}`).join(", ");
  await call.files.write(
    "/intro.md",
    enc(`This report on ${brief.subject} is written for ${brief.audience}. It answers ${plan.sections.length} questions: ${list}.\n`),
  );
  await call.files.write(
    "/conclusion.md",
    enc(`Taken together, the sections answer the brief's questions on ${brief.subject} for ${brief.audience}.\n`),
  );
  return { outputs: {}, summary: "Introduction and conclusion written." };
}
