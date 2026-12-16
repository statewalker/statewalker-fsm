// Scripted stand-ins of the Report agents: Outline and Frame.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const enc = (s: string) => [new TextEncoder().encode(s)];

// The stand-in's judgment, keyed by the questions it reads: a compound question ("X and Y") gets one
// bullet per part on the first try (four), a cost question gets a "figures" bullet, a question asking
// for a prediction no one can make cannot be outlined.
export async function Outline(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  if (brief.questions.some((q) => /lottery/i.test(q))) throw new Error("A question asks for a prediction no report can make.");
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const fixBullets = reason !== undefined && /bullets/.test(reason);
  const sections = brief.questions.map((q) => {
    const heading = q.replace(/\?\s*$/, "").trim();
    if (/ and /i.test(q) && !fixBullets)
      return { heading, bullets: ["The first part", "The second part", "How they relate", "What follows"] };
    if (/cost/i.test(q)) return { heading, bullets: ["What drives the cost", "Cost figures"] };
    if (/risk/i.test(q)) return { heading, bullets: ["The main risks", "How likely each risk is"] };
    return { heading, bullets: ["The short answer", `Why it matters to ${brief.audience}`] };
  });
  const title = reason && !fixBullets ? `${brief.subject}: a revised report` : `${brief.subject}: a report for ${brief.audience}`;
  return { outputs: { outline: { title, sections } }, summary: `Outline with ${sections.length} sections.` };
}

export async function Frame(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const sections = await text(call.files.read("/sections.md")).catch(() => "");
  if (!sections.trim()) throw new Error("sections.md is missing or empty.");
  const n = (sections.match(/^## /gm) ?? []).length;
  await call.files.write("/intro.md", enc(`This report on ${brief.subject} answers ${n} questions for ${brief.audience}.\n`));
  await call.files.write("/conclusion.md", enc(`Taken together, the ${n} sections give ${brief.audience} a working view of ${brief.subject}.\n`));
  const summary = `Introduction and conclusion for ${n} sections`;
  return { outputs: { summary }, summary };
}
