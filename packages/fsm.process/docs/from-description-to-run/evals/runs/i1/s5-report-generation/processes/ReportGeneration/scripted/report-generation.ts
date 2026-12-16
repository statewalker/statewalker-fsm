// Scripted stand-ins for ReportGeneration's agent states (played with --agent scripted).
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const text = (s: string) => [new TextEncoder().encode(s)];

export async function ProposeOutline(call: Call) {
  const brief = input(call.prompt, "brief") ?? {};
  const questions: string[] = input(call.prompt, "questions") ?? [];
  const revised = call.prompt.includes("## Your previous attempt was rejected");
  const title = `${brief.subject ?? "Report"}: a technical report${revised ? " (revised)" : ""}`;
  const sections = questions.map((q) => ({
    heading: q.replace(/\?$/, ""),
    bullets: [`What the reader needs to know about: ${q}`, `The answer for ${brief.audience ?? "the reader"}`],
  }));
  const md = [`# ${title}`, ...sections.map((s, i) => `${i + 1}. **${s.heading}**\n${s.bullets.map((b) => `   - ${b}`).join("\n")}`)].join("\n\n");
  await call.files.write("/outline.md", text(md + "\n"));
  return { outputs: { outline: { title, sections } }, summary: revised ? "revised outline" : "outline proposed" };
}

export async function WriteFrame(call: Call) {
  const brief = input(call.prompt, "brief") ?? {};
  const outline = input(call.prompt, "outline") ?? { sections: [] };
  const round = input(call.prompt, "round") ?? 1;
  await call.files.write("/intro.md", text(`This report on ${brief.subject} is written for ${brief.audience}. It answers ${outline.sections.length} questions.\n`));
  await call.files.write("/conclusion.md", text(outline.sections.map((s: any) => `- ${s.heading}: answered above.`).join("\n") + "\n"));
  return { outputs: { frameRound: round }, summary: `frame for round ${round}` };
}
