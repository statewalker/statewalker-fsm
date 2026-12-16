// Scripted stand-ins of the Section agents (Draft, Check). Their judgments are tables keyed by the
// section's heading, an input the real agent also reads.
type Call = {
  prompt: string;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try { for await (const c of chunks) s += d.decode(c, { stream: true }); } catch { return ""; }
  return s;
};
const input = (prompt: string, name: string) => {
  const line = new RegExp("^- variable `" + name + "` = (.*)$", "m").exec(prompt)?.[1] ?? "";
  for (let end = line.length; end > 0; end = line.lastIndexOf(" — ", end - 1))
    try { return JSON.parse(line.slice(0, end)); } catch {}
  return undefined;
};
// The engine gives the reason under "## How the previous visit ended" (older engines: "## Your previous attempt was rejected").
const rejection = (prompt: string) =>
  /## (?:How the previous visit ended|Your previous attempt was rejected)\n\n([\s\S]*?)\n\n(?:Fix exactly this\.|This is why)/.exec(prompt)?.[1];

// Draft: headings where the writer puts its own heading line in the body, once, or every time.
const DRAFT_SLIPS: Record<string, "once" | "always"> = {
  "What is the rollback plan": "once",
  "What does it cost to run": "always",
};
// Check: what the reviewer finds. "fixOnce": one fix round needed; "neverSatisfied": still notes
// after two fix rounds; "badVerdict": an unusable verdict once.
const REVIEWS: Record<string, "fixOnce" | "neverSatisfied" | "badVerdict"> = {
  "What are the risks": "fixOnce",
  "Which questions stay open": "neverSatisfied",
  "What is the timeline": "badVerdict",
};

export async function Draft(call: Call) {
  const heading = input(call.prompt, "heading") as string;
  const bullets = input(call.prompt, "bullets") as string[];
  const audience = input(call.prompt, "audience") as string;
  const previousText = (input(call.prompt, "previousText") as string | undefined) ?? "";
  const requestComments = (input(call.prompt, "requestComments") as string | undefined) ?? "";
  const attempt = input(call.prompt, "draftAttempt") as number;
  const reason = rejection(call.prompt);
  const slip = DRAFT_SLIPS[heading];
  const before = reason ? await text(call.files.read("/section.md")) : "";
  let body: string;
  if (requestComments && previousText) body = `${previousText.trim()}\n\nChanged as requested: ${requestComments}\n`;
  else body = bullets.map((b) => `${b}. Explained for ${audience}.`).join("\n\n") + "\n";
  if (reason && before && !/^\s{0,3}#/m.test(before)) body = `${before.trim()}\n\nRevised: ${reason.split("\n").join("; ")}\n`;
  if (slip === "always" || (slip === "once" && !reason)) body = `## ${heading}\n\n${body}`;
  await call.files.write("/section.md", enc(body));
  return { outputs: { draftedAttempt: attempt }, summary: `Drafted ${heading}.` };
}

export async function Check(call: Call) {
  const heading = input(call.prompt, "heading") as string;
  const attempt = input(call.prompt, "checkAttempt") as number;
  const requestComments = (input(call.prompt, "requestComments") as string | undefined) ?? "";
  const reason = rejection(call.prompt);
  const section = await text(call.files.read("/section.md"));
  const revisions = (section.match(/^Revised: /gm) ?? []).length;
  const review = REVIEWS[heading];
  if (review === "badVerdict" && !reason) return { outputs: { verdict: "looks fine", fixes: "", checkedAttempt: attempt }, summary: "?" };
  let fixes = "";
  if (review === "fixOnce" && revisions < 1) fixes = "Name the two biggest risks explicitly\nSay how each risk is mitigated";
  if (review === "neverSatisfied") fixes = `Give an owner for each open question\nAdd a date for each decision (round ${revisions + 1})`;
  if (requestComments && !section.includes("Changed as requested")) fixes = `Apply the requester's change: ${requestComments}`;
  return {
    outputs: { verdict: fixes ? "fix" : "accept", fixes, checkedAttempt: attempt },
    summary: fixes ? `Fix ${heading}.` : `Accept ${heading}.`,
  };
}
