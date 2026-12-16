// Scripted stand-ins for the Report's agent states (played by default, offline and reproducible).
// They decide only from their inputs; the `failAt` parameter (a test knob) makes one fail.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };

const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const bytes = (s: string) => [new TextEncoder().encode(s)];

export async function Propose(call: Call) {
  if (input(call.prompt, "failAt") === "Propose") throw new Error("The scripted outline agent was told to fail.");
  const brief = input(call.prompt, "brief") as { subject: string; audience: string; questions: string[] };
  const round = (input(call.prompt, "outlineRound") as number | undefined) ?? 1;
  const title = `${brief.subject}: a report for ${brief.audience}` + (round > 1 ? ` (outline ${round})` : "");
  const sections = brief.questions.map((q) => {
    const topic = q.replace(/\?$/, "");
    const bullets = [`What the question "${topic}" asks`, `The answer, for ${brief.audience}`];
    if (round > 1) bullets.push(`What changed in outline ${round}`);
    return { heading: topic, bullets };
  });
  const md = [`# ${title}`, ...sections.map((s, i) => `## ${i + 1}. ${s.heading}\n\n${s.bullets.map((b) => `- ${b}`).join("\n")}`)];
  await call.files.write("/outline.md", bytes(`${md.join("\n\n")}\n`));
  return { outputs: { outline: { title, sections }, outlineVersion: round }, summary: `Outline ${round}: ${sections.length} sections.` };
}

export async function Frame(call: Call) {
  if (input(call.prompt, "failAt") === "Frame") throw new Error("The scripted framing agent was told to fail.");
  const brief = input(call.prompt, "brief") as { subject: string; audience: string; questions: string[] };
  const round = (input(call.prompt, "round") as number | undefined) ?? 1;
  await call.files.write(
    "/intro.md",
    bytes(`This report on ${brief.subject} answers ${brief.questions.length} questions for ${brief.audience} (round ${round}).\n`),
  );
  await call.files.write("/conclusion.md", bytes(`Each question on ${brief.subject} is answered above (round ${round}).\n`));
  return { outputs: { framedRound: round }, summary: `Introduction and conclusion, round ${round}.` };
}
