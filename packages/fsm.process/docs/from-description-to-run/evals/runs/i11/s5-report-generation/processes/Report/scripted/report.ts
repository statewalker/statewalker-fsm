// Stand-ins for Report's agent states. DraftOutline's judgments are keyed by the exact question
// text (the real agent reads the same questions): one question gets four bullets on the first try
// (a shape the check sends back once), another always gets one bullet (the check's bound).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const enc = (s: string) => [new TextEncoder().encode(s)];

const WRONG_ONCE = "Which vendors offer it today?";
const ALWAYS_WRONG = "What is out of scope?";

const headingOf = (q: string) => q.replace(/[?.!]\s*$/, "").trim();

export async function DraftOutline(call: Call) {
  const brief = call.inputs.brief ?? {};
  const questions: string[] = call.inputs.questionList ?? [];
  const comments = String(call.inputs.outlineComments ?? "").trim();
  const sentBack = /## How the previous visit ended/.test(call.prompt);
  const title = `${String(brief.subject ?? "The subject")}: a report for ${String(brief.audience ?? "its readers")}`;
  const sections = questions.map((q) => {
    const heading = headingOf(q);
    let bullets = [`What ${heading.toLowerCase()} means here`, `The evidence for ${heading.toLowerCase()}`, "What follows from it"];
    if (q === WRONG_ONCE && !sentBack) bullets = [...bullets, "A fourth point"];
    if (q === ALWAYS_WRONG) bullets = ["Only one point"];
    if (comments) bullets = [...bullets.slice(0, 2), `As the requester asked: ${comments}`];
    return { heading, bullets };
  });
  const md = [
    `# ${title}`,
    "",
    ...sections.flatMap((s, i) => [`## ${i + 1}. ${s.heading}`, "", ...s.bullets.map((b) => `- ${b}`), ""]),
  ].join("\n");
  await call.files.write("/outline.md", enc(md));
  return { outputs: { outline: { title, sections } }, summary: `An outline of ${sections.length} sections.` };
}

export async function Frame(call: Call) {
  const plan = call.inputs.outlinePlan ?? { title: "", sections: [] };
  const brief = call.inputs.brief ?? {};
  const headings = (plan.sections ?? []).map((s: { heading: string }) => s.heading).join("; ");
  await call.files.write(
    "/introduction.md",
    enc(`This report on ${brief.subject} is written for ${brief.audience}. It answers, in order: ${headings}.\n`),
  );
  await call.files.write(
    "/conclusion.md",
    enc(`Taken together, the sections on ${headings} give ${brief.audience} what they need to decide.\n`),
  );
  return { outputs: {}, summary: "Introduction and conclusion written." };
}
