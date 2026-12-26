// Section's stand-ins: a writer and a reviewer, keyed by the section's heading as the real agents read it.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
async function readText(call: Call, p: string) {
  let s = "";
  for await (const c of call.files.read(p)) s += new TextDecoder().decode(c);
  return s;
}
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];

// The writer: one paragraph per bullet; after a fix, the previous draft plus a paragraph per note; when redone, the previous
// text plus the change asked. "Overview" headings start with a ## heading on the first try; "Headings" always do (the bound).
export async function Draft(call: Call) {
  const v = call.inputs;
  const reason = reasonOf(call.prompt) ?? "";
  const current = await readText(call, "/section.md");
  let text: string;
  if (reason.startsWith("Reviewer:") || (reason.startsWith("Check:") && /unchanged/.test(reason))) {
    const notes = String(v.notes ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
    text = `${current.trim()}\n\n${notes.map((n) => `${n.replace(/^Add /i, "Here is ").replace(/\.$/, "")}: for ${v.audience}, ${v.heading.toLowerCase()} works this way.`).join("\n\n")}\n`;
  } else if (v.previous) {
    text = `${String(v.previous).trim()}\n\nAs requested: ${String(v.changeRequest).replace(/\.$/, "")}. For ${v.audience}, this applies to ${v.heading.toLowerCase()}.\n`;
  } else {
    text = `${(v.bullets as string[]).map((b) => `${b}: for ${v.audience}, ${v.heading.toLowerCase()} in ${v.subject} comes down to a few plain facts.`).join("\n\n")}\n`;
  }
  const head = /headings/i.test(v.heading) || (/overview/i.test(v.heading) && !reason.startsWith("Check:")) ? `## ${v.heading}\n\n` : "";
  text = head + text.replace(/^#{1,2} .*\n\n/, "");
  await call.files.write("/section.md", enc(text));
  return { outputs: {}, summary: "Section written." };
}

// The reviewer: keyed by heading. "Setup": one fix (a worked example). "Limits": always finds something (two fixes, then a
// note kept). "Tradeoffs": an invalid verdict on the first try. "Undecided": always invalid (the bound). Else accept.
export async function Review(call: Call) {
  const v = call.inputs;
  const reason = reasonOf(call.prompt) ?? "";
  const text = await readText(call, "/section.md");
  const h = String(v.heading);
  if (/undecided/i.test(h) || (/tradeoffs/i.test(h) && !reason.startsWith("Check:"))) return { outputs: { verdict: "maybe", notes: "" }, summary: "Unsure." };
  if (/setup/i.test(h) && !/worked example/i.test(text)) return { outputs: { verdict: "fix", notes: "Add a worked example." }, summary: "One fix." };
  if (/limits/i.test(h)) {
    const note = !/worked example/i.test(text) ? "Add a worked example." : !/cost/i.test(text) ? "Add what it costs." : "Shorten the second paragraph.";
    return { outputs: { verdict: "fix", notes: note }, summary: `Fix: ${note}` };
  }
  return { outputs: { verdict: "accept", notes: "" }, summary: "Accepted." };
}
