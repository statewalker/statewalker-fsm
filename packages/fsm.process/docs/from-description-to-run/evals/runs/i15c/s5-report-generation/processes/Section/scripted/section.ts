// Section's stand-ins, keyed by the section heading (from the outline) as the real agents read it.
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

// "Background": the writer opens with its own ## heading once, then follows the check; "impossible": it always does (bound).
// After the reviewer's notes it adds a line answering them; with previous and changes it applies the changes to previous.
export async function Draft(call: Call) {
  const { heading = "", bullets = "", audience = "", subject = "", previous = "", changes = "" } = call.inputs;
  const reason = reasonOf(call.prompt) ?? "";
  const old = await read(call, "/draft.md");
  let text: string;
  if (reason.startsWith("Reviewer:")) text = `${old.trim()}\n\nRevised per review: ${reason.slice(10)}`;
  else if (old.trim() && reason.startsWith("Check:")) text = old.replace(/^#{1,2} .*\n+/gm, "");
  else if (String(previous).trim()) text = `${String(previous).trim()}\n\nChanged as asked: ${changes}`;
  else {
    const points = String(bullets).split("\n").filter(Boolean).map((b: string) => `${b} (for ${audience}, on ${subject}).`).join(" ");
    text = `${heading} is covered here. ${points}`;
  }
  const keepHeading = /impossible/i.test(heading) || (/background/i.test(heading) && !reason.startsWith("Check:"));
  if (keepHeading && !/^## /m.test(text)) text = `## ${heading}\n\n${text}`;
  await call.files.write("/draft.md", enc(`${text.trim()}\n`));
  return { outputs: {}, summary: "Drafted." };
}

// "Costs": never satisfied (two rounds of fixes, then accepted with notes); "Risks": one fix, then accepted;
// "Trends": an invalid verdict once, then follows the check; "next": accepted with a minor remark; else accepted.
export async function Review(call: Call) {
  const heading = String(call.inputs.heading ?? "");
  const draft = await read(call, "/draft.md");
  const reason = reasonOf(call.prompt) ?? "";
  if (/costs/i.test(heading)) return { outputs: { verdict: "fix", notes: "Give a figure for each cost." }, summary: "Fix." };
  if (/risks/i.test(heading) && !/Revised per review/.test(draft)) return { outputs: { verdict: "fix", notes: "Name a mitigation per risk." }, summary: "Fix." };
  if (/trends/i.test(heading) && !reason.startsWith("Check:")) return { outputs: { verdict: "maybe", notes: "" }, summary: "Unsure." };
  if (/next/i.test(heading)) return { outputs: { verdict: "accept", notes: "Minor: name an owner per step." }, summary: "Accepted with a remark." };
  return { outputs: { verdict: "accept", notes: "" }, summary: "Accepted." };
}
