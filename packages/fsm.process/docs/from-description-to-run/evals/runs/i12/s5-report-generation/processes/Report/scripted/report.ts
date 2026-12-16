// Report's scripted stand-ins. Their judgments are keyed by the brief's subject (an input the real
// agent reads too): see CASES.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};

/** Subjects the stand-in gets wrong: once (a section with one bullet), always (a missing section), or fails. */
const CASES: Record<string, "badOnce" | "badAlways" | "fails"> = {
  "Search relevance tuning": "badOnce",
  "Data retention policy": "badAlways",
  "Payment outage review": "fails",
};

const headingOf = (q: string) => q.replace(/[?.!]+$/, "").trim();

export function DraftOutline(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const feedback = String(call.inputs.feedback ?? "");
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const kase = CASES[brief.subject];
  if (kase === "fails") throw new Error("the assistant could not propose an outline (scripted failure)");
  const titled = /title:\s*(.+)/i.exec(feedback)?.[1]?.trim();
  const title = titled ?? `${brief.subject}: a report for ${brief.audience}`;
  let sections = brief.questions.map((q) => ({
    question: q,
    heading: headingOf(q),
    bullets: [`What ${brief.audience} need to know about: ${headingOf(q).toLowerCase()}`, `The evidence and the trade-offs`],
  }));
  // wrong on every visit that does not answer a failed check (a first draft, a requester's send-back)
  if (kase === "badOnce" && !/bullet points/.test(reason ?? "")) sections[1] = { ...sections[1], bullets: [sections[1].bullets[0]] };
  if (kase === "badAlways") sections = sections.slice(1);
  return { outputs: { outline: { title, sections } }, summary: `Outline with ${sections.length} sections.` };
}

export async function WriteFrame(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const plan = call.inputs.plan as { title: string; sections: { heading: string }[] };
  const intro = `This report on ${brief.subject} is written for ${brief.audience}. It answers ${brief.questions.length} questions: ${plan.sections.map((s) => s.heading).join("; ")}.\n`;
  const body = await text(call.files.read("/body.md"));
  const n = (body.match(/^## /gm) ?? []).length;
  const conclusion = `Taken together, the ${n} sections answer the brief on ${brief.subject}.\n`;
  await call.files.write("/intro.md", enc(intro));
  await call.files.write("/conclusion.md", enc(conclusion));
  return { outputs: {}, summary: "Wrote the introduction and the conclusion." };
}
