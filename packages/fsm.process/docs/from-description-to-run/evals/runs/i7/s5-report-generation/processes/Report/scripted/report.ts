// Scripted stand-ins of the Report agents (Outline, Frame). They read the same inputs as the real
// agent. The SLIPS tables stand for the judgment a real agent may get wrong, keyed by the subject.
type Call = {
  prompt: string;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try { for await (const c of chunks) s += d.decode(c, { stream: true }); } catch { return ""; }
  return s;
};
const input = (prompt: string, name: string) => {
  const line = new RegExp("^- variable `" + name + "` = (.*)$", "m").exec(prompt)?.[1] ?? "";
  for (let end = line.length; end > 0; end = line.lastIndexOf(" — ", end - 1))
    try { return JSON.parse(line.slice(0, end)); } catch {}
  return undefined;
};
// The engine gives the reason under "## How the previous visit ended" (older engines: "## Your previous attempt was rejected").
const rejection = (prompt: string) =>
  /## (?:How the previous visit ended|Your previous attempt was rejected)\n\n(.*)/.exec(prompt)?.[1];
const headingOf = (q: string) => {
  const s = q.replace(/[?.!]+$/, "").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Outline: subjects where the agent merges the last two questions into one section,
// once (until told), or every time.
const OUTLINE_SLIPS: Record<string, "once" | "always"> = {
  "Database failover": "once",
  "Quantum networking": "always",
};
// Frame: subjects where the agent starts the introduction with its own heading, once.
const FRAME_SLIPS: Record<string, "once"> = { "Edge caching": "once" };

export async function Outline(call: Call) {
  const brief = input(call.prompt, "brief") as { subject: string; audience: string; questions: string[] };
  const attempt = input(call.prompt, "outlineAttempt") as number;
  const previous = input(call.prompt, "outline") as { title: string } | undefined;
  const reason = rejection(call.prompt);
  const slip = OUTLINE_SLIPS[brief.subject];
  let sections = brief.questions.map((q) => ({
    heading: headingOf(q),
    bullets: [`What ${brief.audience} need to know about: ${q}`, `The answer for ${brief.subject}, with one example`],
  }));
  if (slip === "always" || (slip === "once" && !reason)) {
    const last = sections.pop()!;
    sections[sections.length - 1].bullets.push(`Also: ${last.heading}`);
  }
  if (reason && previous) sections = sections.map((s) => ({ ...s, bullets: [...s.bullets.slice(0, 2), `As the requester asked: ${reason}`] }));
  const title = `${brief.subject}: a report for ${brief.audience}${reason && previous ? " (revised)" : ""}`;
  return { outputs: { outline: { title, sections }, outlinedAttempt: attempt }, summary: `Outline with ${sections.length} sections.` };
}

export async function Frame(call: Call) {
  const brief = input(call.prompt, "brief") as { subject: string; audience: string; questions: string[] };
  const attempt = input(call.prompt, "frameAttempt") as number;
  const reason = rejection(call.prompt);
  const body = await text(call.files.read("/body.md"));
  const count = (body.match(/^## /gm) ?? []).length;
  const slip = FRAME_SLIPS[brief.subject] === "once" && !reason;
  const intro = `${slip ? "# Introduction\n\n" : ""}This report on ${brief.subject} is written for ${brief.audience}. It answers ${brief.questions.length} questions in ${count} sections.\n`;
  const conclusion = `Taken together, the sections answer every question the brief asked about ${brief.subject}.\n`;
  await call.files.write("/intro.md", enc(intro));
  await call.files.write("/conclusion.md", enc(conclusion));
  return { outputs: { framedAttempt: attempt }, summary: slip ? "Intro with a heading." : "Intro and conclusion." };
}
