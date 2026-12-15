// Scripted stand-ins for Report's agent states (Propose, Frame), played offline.
type Call = {
  prompt: string;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  if (!m) return undefined;
  try {
    return JSON.parse(m[1]);
  } catch {
    return m[1];
  }
};

export async function Propose(call: Call) {
  const brief = input(call.prompt, "brief") as { subject: string; audience: string; questions: string[] };
  if (!brief || !/[a-z]/i.test(brief.subject ?? "")) throw new Error("The subject names nothing to write about.");
  const revisions = Number(input(call.prompt, "outlineRevisions") ?? 0);
  const comment = /Your previous attempt was rejected\s*\n+([^\n]*)/.exec(call.prompt)?.[1] ?? "";
  const sections = brief.questions.map((q) => {
    const heading = q.replace(/\?$/, "").trim();
    if (/trade-?off/i.test(q)) return { heading, bullets: ["The benefits", "The costs and risks", "When each outweighs the other"] };
    if (/benchmark|fast|perform/i.test(q)) return { heading, bullets: ["How it was measured", "Measured numbers"] };
    return { heading, bullets: ["What it is", `Why it matters to ${brief.audience}`] };
  });
  const title = revisions
    ? `${brief.subject}: a report for ${brief.audience} (revision ${revisions})`
    : `${brief.subject}: a report for ${brief.audience}`;
  const md = [
    `# ${title}`,
    ...sections.map((s, i) => `## ${i + 1}. ${s.heading}\n${s.bullets.map((b) => `- ${b}`).join("\n")}`),
    revisions ? `\n_Revised after: ${comment.replace(/\s+/g, " ").trim()}_` : "",
  ].join("\n\n");
  await call.files.write("/outline.md", enc(`${md}\n`));
  return { outputs: { outline: { title, sections }, outlineRound: revisions + 1 }, summary: `Outline round ${revisions + 1}.` };
}

export async function Frame(call: Call) {
  const brief = input(call.prompt, "brief") as { subject: string; audience: string; questions: string[] };
  const round = Number(input(call.prompt, "reportRound"));
  const body = await text(call.files.read("/body.md"));
  const count = (body.match(/^## /gm) ?? []).length;
  await call.files.write(
    "/introduction.md",
    enc(`This report answers ${count} questions on ${brief.subject} for ${brief.audience}, one section per question (assembly ${round}).\n`),
  );
  await call.files.write(
    "/conclusion.md",
    enc(`Taken together, the ${count} sections give ${brief.audience} the answers they asked for on ${brief.subject} (assembly ${round}).\n`),
  );
  return { outputs: { framedRound: round }, summary: `Framed round ${round}.` };
}
