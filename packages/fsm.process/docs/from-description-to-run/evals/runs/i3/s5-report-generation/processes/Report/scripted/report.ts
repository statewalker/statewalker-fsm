// Stand-ins for the Report process's agent states (Propose, Frame). They decide only from what the
// real agent reads: the brief, the rejection reason in the prompt, the body file.
type Call = {
  prompt: string;
  files: {
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
    read(p: string): AsyncIterable<Uint8Array>;
    exists(p: string): Promise<boolean>;
  };
};
type Brief = { subject: string; audience: string; questions: string[] };

const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const readText = async (call: Call, p: string) => {
  if (!(await call.files.exists(p))) return "";
  const dec = new TextDecoder();
  let s = "";
  for await (const chunk of call.files.read(p)) s += dec.decode(chunk, { stream: true });
  return s + dec.decode();
};
const rejection = (prompt: string) => {
  const i = prompt.indexOf("Your previous attempt was rejected");
  return i < 0 ? "" : prompt.slice(i).split("\n").slice(0, 3).join(" ").replace(/^[^:]*:?\s*/, "").trim();
};

export async function Propose(call: Call) {
  const brief = input(call.prompt, "brief") as Brief | undefined;
  if (!brief) throw new Error("No brief to outline.");
  const text = [brief.subject, ...brief.questions].join("\n");
  if (/\battach(ed|ment)\b|\benclosed\b|https?:\/\//i.test(text)) {
    throw new Error("The brief refers to a document the assistant cannot read here.");
  }
  const revision = (input(call.prompt, "outlineRevision") as number | undefined) ?? 0;
  const comments = rejection(call.prompt);
  const sections = brief.questions.map((q, i) => {
    const heading = q.replace(/[?.!]+$/, "").replace(/^(what|how|why|which|when|who)\s+(is|are|does|do|did|can|will)?\s*/i, "");
    const bullets = [`Answer: ${q}`, `What it means for ${brief.audience}`];
    if (revision > 0 && i === 0) bullets.push(`Revision ${revision}: ${comments || "as requested"}`);
    return { heading: heading.charAt(0).toUpperCase() + heading.slice(1), bullets };
  });
  const title = `${brief.subject}: a report for ${brief.audience}${revision ? ` (rev. ${revision})` : ""}`;
  const outline = { title, sections };
  const md = [`# ${title}`, ...sections.map((s) => `## ${s.heading}\n\n${s.bullets.map((b) => `- ${b}`).join("\n")}`)].join("\n\n");
  await call.files.write("/outline.md", enc(`${md}\n`));
  return { outputs: { outline, outlineStamp: revision }, summary: `Outline with ${sections.length} sections (revision ${revision}).` };
}

export async function Frame(call: Call) {
  const brief = input(call.prompt, "brief") as Brief | undefined;
  const round = (input(call.prompt, "reportRound") as number | undefined) ?? 0;
  const body = await readText(call, "/body.md");
  if (!body.trim()) throw new Error("body.md is missing or empty.");
  const headings = [...body.matchAll(/^## (.*)$/gm)].map((m) => m[1]);
  const intro = `This report on ${brief?.subject ?? "the subject"} is written for ${brief?.audience ?? "its audience"}. It covers: ${headings.join("; ")}.${round ? ` (Revised, round ${round}.)` : ""}\n`;
  const conclusion = `Taken together, the ${headings.length} sections answer the questions of the brief for ${brief?.audience ?? "the audience"}.${round ? ` (Round ${round}.)` : ""}\n`;
  await call.files.write("/intro.md", enc(intro));
  await call.files.write("/conclusion.md", enc(conclusion));
  return { outputs: { framedRound: round }, summary: "Introduction and conclusion written." };
}
