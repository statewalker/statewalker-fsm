// Report's stand-ins, exported under the state's name: they decide only from what the real agent also gets.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
async function readText(call: Call, p: string) {
  let s = "";
  for await (const c of call.files.read(p)) s += new TextDecoder().decode(c);
  return s;
}
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const headingOf = (q: string) => q.replace(/\?$/, "").replace(/^(what|how|why|which|when|where|who)\s+(is|are|do|does|to|should|can)?\s*/i, "").replace(/^./, (c) => c.toUpperCase());

// The outline: one section per question. A question joining two things with " and " is split in two on the first try
// (a plausible slip the check catches, then followed); "everything" asks for more bullets than the form allows, every time.
export async function DraftOutline(call: Call) {
  const brief = call.inputs.brief ?? {};
  const reason = reasonOf(call.prompt);
  const comments = String(call.inputs.outlineComments ?? "");
  const checked = reason?.startsWith("Check:");
  const sections: { question: number; heading: string; bullets: string[] }[] = [];
  (brief.questions as string[]).forEach((q, i) => {
    const bullets = [`What ${headingOf(q).toLowerCase()} means for ${brief.audience}`, `The main facts about ${headingOf(q).toLowerCase()} in ${brief.subject}`];
    if (/third bullet|costs?/i.test(comments)) bullets.push(`What ${headingOf(q).toLowerCase()} costs`); // follows the comment, as asked again too
    if (/everything/i.test(q)) bullets.push("Every detail", "Every exception", "Every edge case");
    if (/ and /.test(q) && !checked) {
      const [a, b] = q.split(/ and /);
      sections.push({ question: i + 1, heading: headingOf(a), bullets }, { question: i + 1, heading: headingOf(b), bullets });
    } else sections.push({ question: i + 1, heading: headingOf(q), bullets });
  });
  const named = /call it "([^"]+)"/i.exec(comments)?.[1];
  const title = named ?? `${brief.subject}: a report for ${brief.audience}`;
  return { outputs: { outline: { title, sections } }, summary: `Outline with ${sections.length} sections.` };
}

// Introduction and conclusion from body.md. An audience of "executives" gets a heading on the first try, fixed after the check;
// "archivists" always gets one (the bound).
export async function Frame(call: Call) {
  const brief = call.inputs.brief ?? {};
  const plan = call.inputs.outlinePlan ?? { sections: [] };
  const reason = reasonOf(call.prompt);
  const body = await readText(call, "/body.md");
  const headings = [...body.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const heading = /archivists/i.test(brief.audience) || (/executives/i.test(brief.audience) && !reason?.startsWith("Check:")) ? "## Introduction\n\n" : "";
  const intro = `${heading}This report on ${brief.subject} is written for ${brief.audience}. It answers ${plan.sections.length} questions, one section each: ${headings.join("; ")}.\n`;
  const conclusion = `Taken together, the sections on ${headings.join(", ")} answer the brief's questions about ${brief.subject}.\n`;
  await call.files.write("/introduction.md", enc(intro));
  await call.files.write("/conclusion.md", enc(conclusion));
  return { outputs: {}, summary: "Introduction and conclusion written." };
}
