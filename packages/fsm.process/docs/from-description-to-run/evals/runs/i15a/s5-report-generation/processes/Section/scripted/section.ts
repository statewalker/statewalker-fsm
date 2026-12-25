// Stand-ins of the writer (Draft) and the reviewer (Review). Judgments are keyed by the section's
// heading (scripted/judgments.json); otherwise the reviewer accepts a text naming every bullet.
import judgments from "./judgments.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n([\s\S]*?)\n\n/.exec(prompt)?.[1];
const judge = (heading: string) => (judgments as Record<string, Record<string, string>>)[heading] ?? {};

export async function Draft(call: Call) {
  const { heading, bullets, audience, change, previous } = call.inputs as {
    heading: string;
    bullets: string[];
    audience: string;
    change?: string;
    previous?: string;
  };
  const reason = reasonOf(call.prompt);
  const j = judge(heading);
  let body: string;
  if (reason?.startsWith("Reviewer:")) {
    const before = await text(call.files.read("/section.md"));
    const asked = reason.replace(/^Reviewer:\s*/, "").replace(/\n/g, " ");
    const again = before.includes(`Fixed as the reviewer asked: ${asked}`);
    body = `${before.trim()}\n\n${again ? "Fixed as the reviewer asked again" : "Fixed as the reviewer asked"}: ${asked}\n`;
  } else if (change && previous) {
    body = `${previous.trim()}\n\nChanged as the requester asked: ${change}\n`;
  } else {
    body = `${bullets.map((b) => `${b}: explained for ${audience}.`).join("\n\n")}\n`;
  }
  const headed = j.draft === "headingAlways" || (j.draft === "headingOnce" && !reason);
  await call.files.write("/section.md", enc(`${headed ? `## ${heading}\n\n` : ""}${body.replace(/^## .*\n\n/, "")}`));
  return { outputs: {}, summary: `Section "${heading}" written.` };
}

export async function Review(call: Call) {
  const { heading, bullets } = call.inputs as { heading: string; bullets: string[] };
  const reason = reasonOf(call.prompt);
  const j = judge(heading);
  const section = await text(call.files.read("/section.md"));
  const fixed = /Fixed as the reviewer asked/.test(section);
  if (j.review === "badVerdictAlways" || (j.review === "badVerdictOnce" && !reason?.startsWith("Check:")))
    return { outputs: { verdict: "looks fine" }, summary: "An unclear verdict." };
  if (j.review === "fixAlways") return { outputs: { verdict: "fix", notes: j.notes }, summary: "Fix." };
  if (j.review === "fixOnce" && !fixed) return { outputs: { verdict: "fix", notes: j.notes }, summary: "Fix." };
  const missing = bullets.filter((b) => !section.includes(b));
  if (missing.length)
    return { outputs: { verdict: "fix", notes: missing.map((b) => `Say: ${b}`).join("\n") }, summary: "Fix." };
  return { outputs: { verdict: "accept" }, summary: "Accepted." };
}
