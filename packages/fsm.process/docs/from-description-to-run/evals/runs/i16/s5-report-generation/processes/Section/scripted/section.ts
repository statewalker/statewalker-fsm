// Section's stand-ins. Judgments sit in tables keyed by the section's heading, exactly as the real agents read it.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n([^\n]*)/.exec(prompt)?.[1];
async function readText(call: Call, p: string) {
  let s = "";
  for await (const c of call.files.read(p)) s += new TextDecoder().decode(c);
  return s;
}

// What the reviewer asks to be mentioned, in order, per heading (a heading not listed is accepted at once).
const DEMANDS: [RegExp, string[]][] = [
  [/cost/i, ["the yearly licence fee", "the cost of training"]],
  [/risk/i, ["data loss", "vendor lock-in", "downtime during migration"]],
];
// A reviewer whose verdict is neither accept nor fix (the check's bound).
const UNSURE = /future/i;
// A writer repeating the heading once (fixed when the check says so), or every time (the check's bound).
const HEADING_ONCE = /overview/i;
const HEADING_ALWAYS = /history/i;

export async function Draft(call: Call) {
  const v = call.inputs;
  const reason = reasonOf(call.prompt) ?? "";
  let text: string;
  if (v.changeRequest && v.previous && !reason) {
    text = `${String(v.previous).trim()}\n\nAs the requester asked: ${v.changeRequest}\n`;
  } else if (reason && !reason.startsWith("Check:")) {
    // the reviewer's list: follow each "Mention X" item on the last draft
    const last = (await readText(call, "/section.md")).trim();
    const adds = reason.split(/;\s*/).map((s) => s.replace(/^Mention\s+/i, "").trim()).filter(Boolean);
    text = `${last}\n\nIt also covers ${adds.join(" and ")}.\n`;
  } else if (reason.startsWith("Check:") && !HEADING_ALWAYS.test(v.heading)) {
    text = (await readText(call, "/section.md")).split("\n").filter((l) => !/^\s*#/.test(l)).join("\n").trim() + "\n";
  } else {
    const points = String(v.bullets).split("\n").map((b) => b.replace(/^-\s*/, "").trim()).filter(Boolean);
    text = `${v.question} For ${v.audience}: ${points.join(". ")}.\n`;
    if (HEADING_ONCE.test(v.heading) || HEADING_ALWAYS.test(v.heading)) text = `## ${v.heading}\n\n${text}`;
  }
  await call.files.write("/section.md", enc(text));
  return { outputs: {}, summary: "Drafted." };
}

export async function Review(call: Call) {
  const heading = String(call.inputs.heading);
  const text = await readText(call, "/section.md");
  if (UNSURE.test(heading)) return { outputs: { verdict: "maybe" }, summary: "Unsure." };
  const demands = DEMANDS.find(([k]) => k.test(heading))?.[1] ?? [];
  const missing = demands.find((m) => !text.includes(m));
  if (!missing) return { outputs: { verdict: "accept" }, summary: "Accepted." };
  return { outputs: { verdict: "fix", notes: `Mention ${missing}` }, summary: `Fix: ${missing}.` };
}
