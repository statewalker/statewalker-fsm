// Scripted stand-ins for the Section agents. The writer covers each bullet; it has numbers for a
// benchmark only once a reviewer asked for them, never has a forecast, and refuses confidential
// data (it throws, as a real agent ends with an error). The reviewer asks for what is missing.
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
  return m ? JSON.parse(m[1]) : undefined;
};

export async function Draft(call: Call) {
  const bullets = String(input(call.prompt, "bullets") ?? "");
  const audience = input(call.prompt, "audience");
  const previous = input(call.prompt, "previous") as string | undefined;
  const changes = input(call.prompt, "changes") as string | undefined;
  const fixes = (input(call.prompt, "fixes") as number | undefined) ?? 0;
  if (/confidential/i.test(bullets)) throw new Error("A bullet asks for confidential data that was not given.");
  let out: string;
  if (previous) {
    out = `${previous.trim()}\n\nRevised as requested: ${changes ?? "the requester's changes"}.\n`;
  } else {
    const lines = bullets.split("\n").filter(Boolean).map((b) => `- ${b.replace(/^Answer: /, "")}: explained for ${audience}.`);
    if (/benchmark/i.test(bullets) && fixes >= 1) lines.push("- Measured: 1.8x throughput on the reference load.");
    if (/forecast/i.test(bullets)) lines.push(`- No forecast is available from the brief (draft ${fixes + 1}).`);
    out = `${lines.join("\n")}\n`;
  }
  await call.files.write("/section.md", enc(out));
  return { outputs: { draftedRound: fixes }, summary: `Draft for round ${fixes}.` };
}

export async function Check(call: Call) {
  const bullets = String(input(call.prompt, "bullets") ?? "");
  const fixes = (input(call.prompt, "fixes") as number | undefined) ?? 0;
  const section = await text(call.files.read("/section.md"));
  const notes: string[] = [];
  if (/benchmark/i.test(bullets) && !/Measured:/.test(section)) notes.push("Benchmark bullet: give the measured numbers.");
  if (/forecast/i.test(bullets) && /No forecast/.test(section)) notes.push("Forecast bullet: give the forecast figures it promises.");
  const verdict = notes.length ? "fix" : "accept";
  await call.files.write("/review.md", enc(notes.length ? `${notes.join("\n")}\n` : "Accepted.\n"));
  return { outputs: { verdict, checkedRound: fixes }, summary: verdict };
}
