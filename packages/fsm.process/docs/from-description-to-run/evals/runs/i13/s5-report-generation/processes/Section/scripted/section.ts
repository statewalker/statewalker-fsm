// Section's stand-ins, their behaviour keyed by the section's question (the table below).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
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
const readOr = async (call: Call, p: string) => {
  try {
    return await text(call.files.read(p));
  } catch {
    return "";
  }
};

// "throw": the writer cannot write it; "fixAlways": the reviewer asks for the same fix every round;
// "fixOnce": the reviewer asks for one fix, and the writer's first revision leaves the file as it was;
// "badVerdict": the reviewer's first verdict is neither accept nor fix.
const SECTION_CASES: Record<string, "throw" | "fixAlways" | "fixOnce" | "badVerdict"> = {
  "What does the classified annex say?": "throw",
  "What are the running costs?": "fixAlways",
  "How long does commissioning take?": "fixOnce",
  "Who maintains the plant?": "badVerdict",
};

const reasonOf = (prompt: string) => /## How the previous visit ended\n\n([\s\S]*?)(?:\n\n|$)/.exec(prompt)?.[1] ?? "";

export async function Draft(call: Call) {
  const { question, bullets, audience, changes, previous } = call.inputs;
  const kind = SECTION_CASES[question];
  if (kind === "throw") throw new Error(`the writer has no access to what "${question}" asks about (scripted failure)`);
  const reason = reasonOf(call.prompt);
  const current = await readOr(call, "/section.md");
  let out: string;
  if (reason.startsWith("Review:")) {
    // a fix round: the fixOnce writer leaves the file as it was the first time
    out = kind === "fixOnce" && !current.includes("Revised per review")
      ? current
      : `${current.trim()}\n\nRevised per review: ${reason.slice("Review:".length).trim().split("\n")[0]}\n`;
  } else if (reason.startsWith("Check:")) {
    out = `${current.trim()}\n\nRevised per review: the notes the check repeated.\n`;
  } else if (changes) {
    out = `${String(previous ?? "").trim()}\n\nChanged at the requester's request: ${changes}\n`;
  } else {
    const points = String(bullets).split("\n").map((b) => b.replace(/^\s*-\s*/, "").trim()).filter(Boolean);
    out = `For ${audience}: ${question}\n\n${points.map((p) => `- ${p}.`).join("\n")}\n`;
  }
  await call.files.write("/section.md", enc(out));
  return { outputs: {}, summary: "Section written." };
}

export async function Review(call: Call) {
  const { question } = call.inputs;
  const kind = SECTION_CASES[question];
  const draft = await readOr(call, "/section.md");
  const reason = reasonOf(call.prompt);
  if (kind === "fixAlways")
    return { outputs: { verdict: "fix", notes: "Give the cost per MWh, with its year." }, summary: "fix" };
  if (kind === "fixOnce" && !draft.includes("Revised per review"))
    return { outputs: { verdict: "fix", notes: "Say how many weeks commissioning takes." }, summary: "fix" };
  if (kind === "badVerdict" && !reason.startsWith("Check:"))
    return { outputs: { verdict: "looks fine mostly", notes: "" }, summary: "unclear" };
  return { outputs: { verdict: "accept", notes: "" }, summary: "accept" };
}
