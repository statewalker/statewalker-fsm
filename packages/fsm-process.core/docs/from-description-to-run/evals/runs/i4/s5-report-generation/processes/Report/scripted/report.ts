// Scripted stand-ins for the Report agent states: an outline built from the brief, and an
// introduction and conclusion built from the sections. They read only what the real agent reads.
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
  return m ? JSON.parse(m[1]) : undefined;
};
const reasonOf = (prompt: string) => {
  const i = prompt.indexOf("Your previous attempt was rejected");
  return i < 0 ? "" : prompt.slice(i).split("\n").slice(1).join(" ").trim().split(/\s+/).slice(0, 12).join(" ");
};

export async function Propose(call: Call) {
  const brief = input(call.prompt, "brief") as { subject: string; audience: string; questions: string[] };
  const round = (input(call.prompt, "outlineRound") as number | undefined) ?? 0;
  const reason = reasonOf(call.prompt);
  const title = `${brief.subject}: a report for ${brief.audience}${round ? ` (revision ${round})` : ""}`;
  const sections = brief.questions.map((q) => {
    const heading = q.replace(/\?+$/, "").trim();
    const bullets = [`Answer: ${q}`, `What it means for ${brief.audience}`];
    if (round) bullets.push(`Revised (round ${round}) for: ${reason || "the requester's comments"}`);
    return { heading, bullets };
  });
  const md = [`# ${title}`, ...sections.map((s, i) => `## ${i + 1}. ${s.heading}\n${s.bullets.map((b) => `- ${b}`).join("\n")}`)];
  await call.files.write("/outline.md", enc(`${md.join("\n\n")}\n`));
  return { outputs: { outline: { title, sections }, outlinedRound: round }, summary: `Outline, round ${round}.` };
}

export async function Frame(call: Call) {
  const brief = input(call.prompt, "brief") as { subject: string; audience: string };
  const gathered = input(call.prompt, "gathered") as number;
  const body = await text(call.files.read("/body.md"));
  const headings = [...body.matchAll(/^## \d+\. (.*)$/gm)].map((m) => m[1]);
  await call.files.write(
    "/intro.md",
    enc(`This report on ${brief.subject} is written for ${brief.audience}. It covers, in order: ${headings.join("; ")}.\n`),
  );
  await call.files.write(
    "/conclusion.md",
    enc(`Taken together, the ${headings.length} sections answer the questions on ${brief.subject} (edition ${gathered}).\n`),
  );
  return { outputs: { framedFor: gathered }, summary: "Introduction and conclusion." };
}
