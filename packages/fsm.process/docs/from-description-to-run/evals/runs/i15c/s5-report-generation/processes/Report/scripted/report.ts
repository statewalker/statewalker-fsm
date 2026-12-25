// Report's stand-ins: decide only from what the real agent gets (inputs, its folder, the prompt).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
async function read(call: Call, p: string) {
  let s = "";
  try { for await (const c of call.files.read(p)) s += new TextDecoder().decode(c); } catch { return ""; }
  return s;
}
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const headingOf = (q: string) => { const h = q.replace(/[?.!]+$/, "").trim(); return h.charAt(0).toUpperCase() + h.slice(1); };

// Keyed by the brief: "everything" in the subject asks for more than three points per section and never fits (the bound);
// "in detail" in a question gets four bullets in the first outline, then follows the check's reason; comments are applied to the title.
export async function Outline(call: Call) {
  const brief = call.inputs.brief ?? {};
  const feedback = String(call.inputs.feedback ?? "");
  const reason = reasonOf(call.prompt);
  const old = await read(call, "/outline.md");
  const always4 = /everything/i.test(brief.subject ?? "");
  let title = /^# (.*)$/m.exec(old)?.[1] ?? `${brief.subject}: a report for ${brief.audience}`;
  // "as it stands" in the comments: left unchanged once (the check's unchanged rule), applied after the check's reason.
  const holdOnce = /as it stands/i.test(feedback) && !reason?.startsWith("Check:");
  if (feedback && !holdOnce && (reason === feedback || /unchanged/.test(reason ?? ""))) title = `${title} (revised: ${feedback})`;
  const sections = (brief.questions ?? []).map((q: string) => {
    const many = always4 || (/in detail/i.test(q) && !old.trim());
    const bullets = [`What it means for ${brief.audience}`, "The evidence and an example", ...(many ? ["The history", "Open questions"] : [])];
    return `## ${headingOf(q)}\n\n${bullets.map((b) => `- ${b}`).join("\n")}`;
  });
  await call.files.write("/outline.md", enc(`# ${title}\n\n${sections.join("\n\n")}\n`));
  return { outputs: {}, summary: `Outline with ${sections.length} sections.` };
}

// "headlines" in the subject: the assistant keeps headings in the introduction (the bound); else plain paragraphs.
export async function Frame(call: Call) {
  const brief = call.inputs.brief ?? {};
  const plan = call.inputs.plan ?? { sections: [] };
  const body = await read(call, "/body.md");
  const heads = (plan.sections ?? []).map((s: { heading: string }) => s.heading).join(", ");
  const h = /headlines/i.test(brief.subject ?? "") ? "## Introduction\n\n" : "";
  await call.files.write("/intro.md", enc(`${h}This report on ${brief.subject} is written for ${brief.audience}. It covers: ${heads}.\n`));
  const words = body.split(/\s+/).filter(Boolean).length;
  await call.files.write("/conclusion.md", enc(`Together the ${plan.sections.length} sections (${words} words) answer the questions of the brief on ${brief.subject}.\n`));
  return { outputs: {}, summary: "Introduction and conclusion written." };
}
