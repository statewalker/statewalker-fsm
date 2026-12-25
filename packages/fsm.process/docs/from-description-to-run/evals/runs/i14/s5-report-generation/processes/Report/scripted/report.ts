// Report's scripted stand-ins: the assistant's outline and frame, decided only from their inputs.
type Call = { prompt: string; inputs: Record<string, any>; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => { let s = ""; const d = new TextDecoder(); try { for await (const c of chunks) s += d.decode(c, { stream: true }); } catch { return ""; } return s; };

// Subjects the stand-in drafts badly: once (fixed after the check's reason), or always.
const SHORT_ONCE = new Set(["Sloppy outline"]);
const SHORT_ALWAYS = new Set(["Broken outline"]);

export async function Outline(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const feedback = String(call.inputs.outlineFeedback ?? "");
  const checked = /## How the previous visit ended\n\nCheck: /.test(call.prompt);
  const three = /three bullet/i.test(feedback);
  let qs = brief.questions;
  if (SHORT_ALWAYS.has(brief.subject) || (SHORT_ONCE.has(brief.subject) && !checked)) qs = qs.slice(0, -1);
  const out = [`# ${brief.subject}: a technical report`, ""];
  for (const q of qs) {
    const h = q.replace(/\?$/, "");
    out.push(`## ${h}`, `- Context: ${h}`, `- Evidence: ${h}`);
    if (three) out.push(`- Recommendation: ${h}`);
    out.push("");
  }
  await call.files.write("/outline.md", enc(out.join("\n")));
  return { outputs: {}, summary: `${qs.length} sections${three ? ", three bullets each" : ""}` };
}

export async function Frame(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const sections = await text(call.files.read("/body.md"));
  const n = (sections.match(/^## /gm) ?? []).length;
  await call.files.write("/intro.md", enc(`This report on ${brief.subject} is written for ${brief.audience}. It answers ${brief.questions.length} questions: ${brief.questions.join(" ")}\n`));
  await call.files.write("/conclusion.md", enc(`Across its ${n} sections the report answered each question for ${brief.audience}.\n`));
  return { outputs: {}, summary: "intro and conclusion" };
}
