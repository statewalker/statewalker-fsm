// Scripted stand-ins for Section's writer and reviewer. The reviewer judges what it reads: every
// bullet must be said; a section about cost must give a figure; a section about risks must name an
// owner. The writer adds a figure when asked, but can only say an owner is "to be decided", so a
// risk section reaches the two-round limit with its notes kept.
type Call = { prompt: string; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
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
const reasonOf = (prompt: string) => /## Your previous attempt was rejected\n\n([\s\S]*?)\n\nFix exactly this\./.exec(prompt)?.[1];

export async function Write(call: Call) {
  const heading = String(input(call.prompt, "heading"));
  const bullets = String(input(call.prompt, "bullets")).split("\n").filter(Boolean);
  const audience = String(input(call.prompt, "audience"));
  const changes = input(call.prompt, "changes") as string | undefined;
  const previous = input(call.prompt, "previous") as string | undefined;
  const round = (input(call.prompt, "fixes") as number | undefined) ?? 0;
  const reason = reasonOf(call.prompt);
  let out: string;
  if (changes && previous) {
    const line = `Changed on request: ${changes}`;
    out = previous.includes(line) ? previous : `${previous.trimEnd()}\n\n${line}\n`;
  } else {
    out = `## ${heading}\n\nFor ${audience}:\n\n${bullets.map((b) => `- ${b}: explained in plain terms.`).join("\n")}\n`;
  }
  if (reason) {
    if (/figure|cost/i.test(reason) && !out.includes("12,000 EUR")) out += `\nThe yearly cost is 12,000 EUR.\n`;
    if (/owner/i.test(reason) && !out.includes("Owner:")) out += `\nOwner: to be decided.\n`;
    out += `\nFixed (round ${round}): ${reason.replace(/\n/g, "; ")}\n`;
  }
  await call.files.write("/section.md", enc(out));
  return { outputs: { draftedRound: round }, summary: `Section "${heading}", round ${round}.` };
}

export async function Review(call: Call) {
  const heading = String(input(call.prompt, "heading"));
  const bullets = String(input(call.prompt, "bullets")).split("\n").filter(Boolean);
  const round = (input(call.prompt, "fixes") as number | undefined) ?? 0;
  const section = await text(call.files.read("/section.md"));
  const fixes: string[] = [];
  for (const b of bullets) if (!section.includes(b)) fixes.push(`Say this bullet point: ${b}`);
  if (/cost/i.test(heading) && !/\d[\d,.]*\s*(EUR|USD|\$|€)/.test(section)) fixes.push("Give the yearly cost as a figure.");
  if (/risk/i.test(heading) && !/Owner: (?!to be decided)[A-Z][a-z]+/.test(section)) fixes.push("Name an owner for each risk.");
  const verdict = fixes.length ? "fix" : "accept";
  return { outputs: { verdict, notes: fixes.join("\n"), reviewedRound: round }, summary: `${verdict}: ${heading}` };
}
