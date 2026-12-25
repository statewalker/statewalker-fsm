// Section's scripted stand-ins: the writer and the reviewer, decided only from their inputs.
// Their judgments are keyed by the section's heading (the brief's question without its '?').
type Call = { prompt: string; inputs: Record<string, any>; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => { let s = ""; const d = new TextDecoder(); try { for await (const c of chunks) s += d.decode(c, { stream: true }); } catch { return ""; } return s; };
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n([\s\S]*?)\n\n/.exec(prompt)?.[1];

const WRITER: Record<string, "partial" | "stubborn" | "lazy" | "blank"> = {
  "What does the migration cost": "partial",   // misses the last bullet once
  "What are the open risks": "stubborn",       // always misses the last bullet: accepted after two fixes
  "Who maintains it": "lazy",                  // misses the last bullet, leaves the file unchanged once
  "What is left blank": "blank",               // writes nothing: the agent fails
};
const REVIEWER: Record<string, "invalidOnce" | "invalidAlways"> = {
  "How fast is it": "invalidOnce",
  "How safe is it": "invalidAlways",
};

export async function Draft(call: Call) {
  const { heading, bullets, audience } = call.inputs as { heading: string; bullets: string[]; audience: string };
  const changes = String(call.inputs.changes ?? "").trim();
  const previous = String(call.inputs.previous ?? "");
  const reason = reasonOf(call.prompt);
  const kind = WRITER[heading];
  const before = await text(call.files.read("/section.md"));
  if (kind === "blank") return { outputs: {}, summary: "nothing written" };
  if (kind === "lazy" && reason !== undefined && !reason.startsWith("Check:")) {
    await call.files.write("/section.md", enc(before));
    return { outputs: {}, summary: "left unchanged" };
  }
  const missLast = kind === "stubborn" || ((kind === "partial" || kind === "lazy") && reason === undefined);
  const covered = missLast ? bullets.slice(0, -1) : bullets;
  const lines = covered.map((b) => `${b}: explained for ${audience}.`);
  if (kind === "stubborn" && before) lines.push(`Revision ${(before.match(/Revision \d+/g) ?? []).length + 1}: tightened wording.`, ...(before.match(/Revision \d+: tightened wording\./g) ?? []));
  let out = lines.join("\n\n") + "\n";
  if (changes) out = `${previous.trim()}\n\nChange applied: ${changes}\n`;
  await call.files.write("/section.md", enc(out));
  return { outputs: {}, summary: `${covered.length}/${bullets.length} bullets${changes ? ", changes applied" : ""}` };
}

export async function Review(call: Call) {
  const { heading, bullets } = call.inputs as { heading: string; bullets: string[] };
  const changes = String(call.inputs.changes ?? "").trim();
  const reason = reasonOf(call.prompt);
  const kind = REVIEWER[heading];
  if (kind === "invalidAlways" || (kind === "invalidOnce" && !reason?.startsWith("Check:"))) return { outputs: { verdict: "maybe", notes: "" }, summary: "unsure" };
  const section = await text(call.files.read("/section.md"));
  const missing = bullets.filter((b) => !section.includes(b));
  const notes = missing.map((b) => `Cover the bullet "${b}".`);
  if (changes && !section.includes(changes)) notes.push(`Make the requested change: ${changes}`);
  return notes.length ? { outputs: { verdict: "fix", notes: notes.join("\n") }, summary: "fix" } : { outputs: { verdict: "accept", notes: "" }, summary: "accept" };
}
