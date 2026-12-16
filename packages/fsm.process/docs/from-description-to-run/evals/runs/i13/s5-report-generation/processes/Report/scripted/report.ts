// Report's stand-ins. Outline proposes one section per question, its behaviour keyed by the brief's
// subject (the table below); Frame writes the introduction and conclusion from the brief and plan.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const enc = (s: string) => [new TextEncoder().encode(s)];

// How the outline goes wrong, by subject: "once" (a section short of bullets until a check sends it
// back), "always" (every outline one bullet short), "throw" (the assistant cannot outline it).
const OUTLINE_CASES: Record<string, "once" | "always" | "throw"> = {
  "Geothermal wells": "once",
  "Tidal energy storage": "always",
  "Quantum ledger audits": "throw",
};

export function Outline(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  const kind = OUTLINE_CASES[brief.subject];
  if (kind === "throw") throw new Error(`the assistant could not outline "${brief.subject}" (scripted failure)`);
  const broken = kind === "always" || (kind === "once" && !reason.startsWith("Check:"));
  const comments = String(call.inputs.outlineComments ?? "").trim();
  const title = comments
    ? `${brief.subject}: a revised report for ${brief.audience}`
    : `${brief.subject}: a report for ${brief.audience}`;
  const sections = brief.questions.map((q, i) => ({
    heading: q.replace(/\?$/, ""),
    bullets:
      broken && i === 0
        ? [`The short answer to: ${q}`]
        : [`The short answer to: ${q}`, `What it means for ${brief.audience}`],
  }));
  return { outputs: { outline: { title, sections } }, summary: broken ? "An outline (one section short)." : "An outline." };
}

export async function Frame(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const plan = call.inputs.plan as { title: string; sections: { heading: string }[] };
  const intro =
    `This report on ${brief.subject} is written for ${brief.audience}. It answers ${brief.questions.length} ` +
    `question(s), in order: ${plan.sections.map((s) => s.heading).join("; ")}.\n`;
  const conclusion = `Taken together, the sections answer every question of the brief on ${brief.subject}.\n`;
  await call.files.write("/intro.md", enc(intro));
  await call.files.write("/conclusion.md", enc(conclusion));
  return { outputs: {}, summary: "Introduction and conclusion written." };
}
