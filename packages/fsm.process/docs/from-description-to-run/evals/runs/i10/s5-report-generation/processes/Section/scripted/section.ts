// Stand-ins for Section's agent states (Draft, Review), played when no agent CLI runs.
// The writer's judgment is keyed by the section's heading (from the requester's question):
// - "What are the limits": the first draft leaves out the last bullet; it is fixed once reviewed;
// - "What problems remain open": every draft leaves out the last bullet (the fix rounds run out).
// The reviewer reads the draft as the real one does: a bullet whose text the draft does not say is a fix.
// - "Which results are unclear": the reviewer cannot decide and returns "unsure" (no verdict).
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
const bulletsOf = (v: unknown) =>
  String(v ?? "")
    .split("\n")
    .map((b) => b.trim())
    .filter(Boolean);

const MISSES_LAST_ONCE = ["What are the limits"];
const NEVER_COVERS_LAST = ["What problems remain open"];
const UNDECIDED_REVIEWER = ["Which results are unclear"];

export async function Draft(call: Call) {
  const heading = String(call.inputs.heading);
  const audience = String(call.inputs.audience);
  const bullets = bulletsOf(call.inputs.bullets);
  const reviewed = /## How the previous visit ended\n\n/.test(call.prompt);
  const skipLast = NEVER_COVERS_LAST.includes(heading) || (MISSES_LAST_ONCE.includes(heading) && !reviewed);
  const said = skipLast ? bullets.slice(0, -1) : bullets;
  let body = said.map((b) => `${b}. Explained for ${audience}.`).join("\n\n");
  const changes = String(call.inputs.changes ?? "").trim();
  if (changes) body += `\n\nRevised at the requester's request: ${changes}.`;
  await call.files.write("/section.md", enc(`${body}\n`));
  return { outputs: {}, summary: `Draft of "${heading}" (${said.length}/${bullets.length} bullets).` };
}

export async function Review(call: Call) {
  const heading = String(call.inputs.heading);
  const bullets = bulletsOf(call.inputs.bullets);
  const draft = await text(call.files.read("/section.md"));
  if (UNDECIDED_REVIEWER.includes(heading)) {
    await call.files.write("/review.md", enc("I cannot tell whether this section is right.\n"));
    return { outputs: { verdict: "unsure" }, summary: "No verdict." };
  }
  const missing = bullets.filter((b) => !draft.includes(b));
  const verdict = missing.length ? "fix" : "accept";
  const review = missing.length ? missing.map((b) => `- Say what the bullet promises: "${b}"`).join("\n") : "Nothing to fix.";
  await call.files.write("/review.md", enc(`${review}\n`));
  return { outputs: { verdict }, summary: verdict };
}
