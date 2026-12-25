// Stand-ins of the assistant (Outline, Frame). Cases are keyed by the brief's subject (scripted/cases.json).
import cases from "./cases.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Section = { question: number; heading: string; bullets: string[] };
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const caseOf = (subject: string) => (cases as Record<string, Record<string, string>>)[subject] ?? {};

export async function Outline(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const reason = reasonOf(call.prompt);
  const c = caseOf(brief.subject);
  const prev = call.inputs.outlinePlan as { title: string; sections: Section[] } | undefined;
  const comments = call.inputs.outlineComments as string | undefined;
  let outline: { title: string; sections: Section[] };
  if (prev && comments && !reason?.startsWith("Check:")) {
    outline = JSON.parse(JSON.stringify(prev));
    const add = /add "([^"]+)" to section (\d+)/i.exec(comments);
    if (add) {
      const s = outline.sections[Number(add[2]) - 1];
      const again = s.bullets.some((b) => b.startsWith(add[1]));
      if (again) s.bullets = s.bullets.map((b) => (b.startsWith(add[1]) ? `${add[1]} (as asked again)` : b));
      else if (s.bullets.length < 3) s.bullets.push(add[1]);
      else s.bullets[2] = add[1];
    }
  } else {
    outline = {
      title: `${brief.subject}: a technical report`,
      sections: brief.questions.map((q, i) => ({
        question: i + 1,
        heading: q.replace(/\?$/, "").trim(),
        bullets: [`The answer to: ${q}`, `What it means for ${brief.audience}`],
      })),
    };
  }
  if (c.outline === "tooManyBulletsOnce" && !reason) outline.sections[0].bullets.push("Extra point", "Another point");
  if (c.outline === "noTitle") outline.title = "";
  return { outputs: { outline }, summary: `Outline with ${outline.sections.length} sections.` };
}

export async function Frame(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const plan = call.inputs.outlinePlan as { title: string; sections: Section[] };
  const reason = reasonOf(call.prompt);
  const c = caseOf(brief.subject);
  const body = await text(call.files.read("/body.md"));
  const headed = c.frame === "headingAlways" || (c.frame === "headingOnce" && !reason);
  const heads = plan.sections.map((s) => s.heading).join("; ");
  const changed = /Changed as the requester asked/.test(body) ? " It reflects the requested changes." : "";
  const intro = `${headed ? "## Introduction\n\n" : ""}This report on ${brief.subject} is written for ${brief.audience}. It answers ${brief.questions.length} questions: ${heads}.${changed}\n`;
  const conclusion = `Taken together, the sections on ${heads} answer the brief for ${brief.audience}.\n`;
  await call.files.write("/intro.md", enc(intro));
  await call.files.write("/conclusion.md", enc(conclusion));
  return { outputs: {}, summary: "Introduction and conclusion written." };
}
