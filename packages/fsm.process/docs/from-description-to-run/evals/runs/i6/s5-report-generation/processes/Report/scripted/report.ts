// Scripted stand-ins for Report's agent states: the assistant's outline (revised to follow the
// requester's comments) and the introduction and conclusion read from the sections.
type Call = { prompt: string; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const reasonOf = (prompt: string) => /## Your previous attempt was rejected\n\n(.*)/.exec(prompt)?.[1];

export async function Outline(call: Call) {
  const brief = input(call.prompt, "brief") as { subject: string; audience: string; questions: string[] };
  const round = (input(call.prompt, "outlineRevisions") as number | undefined) ?? 0;
  const reason = reasonOf(call.prompt);
  const sections = brief.questions.map((q) => {
    const heading = q.replace(/\?\s*$/, "").trim();
    const bullets = [`What ${brief.audience} need to know: ${heading.toLowerCase()}`, `The evidence behind the answer`];
    if (reason) bullets.push(`As asked in review: ${reason}`);
    return { heading, bullets };
  });
  const title = `${brief.subject}: a report for ${brief.audience}`;
  const md = [`# ${title}`, ...sections.map((s, i) => `## ${i + 1}. ${s.heading}\n\n${s.bullets.map((b) => `- ${b}`).join("\n")}`)].join("\n\n");
  await call.files.write("/outline.md", enc(`${md}\n`));
  return { outputs: { outline: { title, sections }, outlineRound: round }, summary: `Outline, round ${round}.` };
}

export async function Frame(call: Call) {
  const brief = input(call.prompt, "brief") as { subject: string; audience: string; questions: string[] };
  const round = (input(call.prompt, "finalRound") as number | undefined) ?? 0;
  const body = await text(call.files.read("/body.md"));
  const reason = reasonOf(call.prompt);
  const headings = [...body.matchAll(/^## (.*)$/gm)].map((m) => m[1]);
  const intro = `This report on ${brief.subject} is written for ${brief.audience}. It answers ${brief.questions.length} questions: ${brief.questions.join(" ")}\n`;
  let conclusion = `The sections ${headings.map((h) => `"${h}"`).join(", ")} answer the questions in turn.\n`;
  if (reason) conclusion += `\nThis version reflects the requested changes: ${reason}\n`;
  await call.files.write("/intro.md", enc(intro));
  await call.files.write("/conclusion.md", enc(conclusion));
  return { outputs: { framedRound: round }, summary: `Introduction and conclusion, round ${round}.` };
}
