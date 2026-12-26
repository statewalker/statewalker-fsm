// Onboarding's stand-in for Welcome, played by default so runs are reproducible offline.
// It decides only from what the real agent also gets: the inputs, its folder and the prompt.
import drafts from "./welcome.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
async function read(call: Call, p: string) {
  let s = "";
  for await (const c of call.files.read(p)) s += new TextDecoder().decode(c);
  return s;
}

export async function Welcome(call: Call) {
  const { request = {}, startDate, startTime, confirmations = {}, feedback } = call.inputs;
  // A reason arrives as "## How the previous visit ended\n\n<reason>"; a check's starts with "Check: ".
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  // Judgments keyed by the new hire's name (exact, one path each): a draft that leaves out the desk line.
  const judged = (drafts as Record<string, { dropsDesk?: "first" | "always"; slowMs?: number }>)[request.name] ?? {};
  const slip = judged.dropsDesk;
  // A slow writer (one path's name): the time a real agent takes, so a withdrawal can come while it works.
  if (judged.slowMs) await new Promise((r) => setTimeout(r, judged.slowMs));
  const previous = await read(call, "/welcome.md");
  const dropDesk = slip === "always" || (slip === "first" && !previous && !reason.startsWith("Check:"));
  const ask = request.buddy || "your hiring manager";
  const lines = [
    `Dear ${request.name}, welcome to ${request.team} as our new ${request.role}.`,
    "",
    `Start time: ${startTime} on ${startDate}`,
    ...(dropDesk ? [] : [`Desk: ${confirmations.facilities?.desk}`]),
    `Ask for at reception: ${ask}`,
    "",
    "## First week",
    "",
    `- Day 1: meet ${ask} at reception, collect your badge, set up your ${confirmations.it?.laptop ?? ""} laptop (asset ${confirmations.it?.assetTag ?? "to be confirmed"}) and accounts.`,
    `- Day 2: meet the ${request.team} team.`,
    "- Day 3: first tasks with your buddy.",
    "- Day 4: one-to-one with your manager.",
    "- Day 5: a short survey on your first week.",
  ];
  // The manager's notes: kept from the earlier draft, each round adds the latest note's change.
  const kept = [...previous.matchAll(/^Note: .*$/gm)].map((m) => m[0]);
  if (feedback && !kept.includes(`Note: ${feedback}`)) kept.push(`Note: ${feedback}`);
  const body = `${lines.join("\n")}\n${kept.length ? `\n${kept.join("\n")}\n` : ""}`;
  await call.files.write("/welcome.md", enc(body));
  return { outputs: {}, summary: dropDesk ? "Draft without the desk line." : "Welcome email written." };
}
