// Scripted stand-ins for Section's writer and reviewer, played offline. They decide only from what
// the real agents read: the question (a trade-off needs a second pass; numbers the writer cannot
// measure; confidential data), the bullets, the reviewer's list and the requester's comments.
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
  if (!m) return undefined;
  try {
    return JSON.parse(m[1]);
  } catch {
    return m[1];
  }
};
const lines = (s: unknown) => String(s ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

export async function Write(call: Call) {
  const question = String(input(call.prompt, "question") ?? "");
  if (/confidential|internal/i.test(question)) throw new Error("The question needs data the writer cannot reach.");
  const bullets = lines(input(call.prompt, "bullets"));
  const audience = String(input(call.prompt, "audience") ?? "");
  const request = input(call.prompt, "request") as string | undefined;
  const fixes = Number(input(call.prompt, "fixes") ?? 0);
  // A first draft of a trade-off covers only its first point; the reviewer's list brings the rest.
  const covered = /trade-?off/i.test(question) && fixes === 0 ? bullets.slice(0, 1) : bullets;
  const paras = covered.map((b) =>
    /numbers/i.test(b)
      ? `**${b}**: not available to the writer; no measurements were provided (draft ${fixes + 1}).`
      : `**${b}**: for ${audience}, this answers "${question}" (draft ${fixes + 1}).`,
  );
  if (request) paras.push(`Changed as the requester asked: ${request}`);
  await call.files.write("/section.md", enc(`${paras.join("\n\n")}\n`));
  return { outputs: { draftedRound: fixes + 1 }, summary: `Draft ${fixes + 1}.` };
}

export async function Review(call: Call) {
  const section = await text(call.files.read("/section.md"));
  const bullets = lines(input(call.prompt, "bullets"));
  const request = input(call.prompt, "request") as string | undefined;
  const round = Number(input(call.prompt, "draftedRound"));
  const notes: string[] = [];
  for (const b of bullets) if (!section.includes(`**${b}**`)) notes.push(`Cover the bullet "${b}".`);
  if (/not available/i.test(section)) notes.push("Give the measured numbers instead of saying they are not available.");
  if (request && !section.includes(request)) notes.push(`Follow the requester's comments: ${request}`);
  return {
    outputs: { verdict: notes.length ? "fix" : "accept", notes: notes.join("\n"), reviewedRound: round },
    summary: notes.length ? `fix (${notes.length})` : "accept",
  };
}
