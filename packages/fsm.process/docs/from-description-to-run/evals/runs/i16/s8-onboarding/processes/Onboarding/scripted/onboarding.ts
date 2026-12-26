// Onboarding's stand-in for the welcome email's writer: decides only from what the real agent gets.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
async function readText(call: Call, p: string): Promise<string> {
  let s = "";
  for await (const chunk of call.files.read(p)) s += new TextDecoder().decode(chunk);
  return s;
}

// Judgments keyed by the new hire's name, as the writer reads it: a slip the check catches.
const SLIPS: Record<string, { part: "desk" | "schedule"; always: boolean }> = {
  "Lee Park": { part: "desk", always: false },   // forgets the desk line once, follows the check's reason
  "Kim Ode": { part: "schedule", always: true },  // never gets the schedule heading right
};

// Writers that take a while (a long first draft), keyed by name: a withdrawal can arrive while they write.
const SLOW: Record<string, number> = { "Noor Haddad": 4000 };
const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => { const t = setTimeout(resolve, ms); signal?.addEventListener("abort", () => { clearTimeout(t); resolve(); }); });

export async function Draft(call: Call, opts?: { signal?: AbortSignal }) {
  const { request = {}, confirmations = {}, startDateText, startTime, firstWeekSchedule = "", changes } = call.inputs;
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  const previous = await readText(call, "/welcome-email.md");
  if (SLOW[String(request.name)]) await sleep(SLOW[String(request.name)], opts?.signal);
  const slip = SLIPS[String(request.name)];
  const followsCheck = reason.startsWith("Check:");
  const skip = slip && (slip.always || !followsCheck) ? slip.part : undefined;
  // Earlier changes kept: lines "As you asked: …" of the previous draft, then the new one.
  const asked = previous.split("\n").filter((l) => l.startsWith("As you asked"));
  const change = String(changes ?? "").trim();
  if (change && !reason.startsWith("Check:")) asked.push(asked.some((l) => l.endsWith(change)) ? `As you asked again: ${change}` : `As you asked: ${change}`);
  const lines = [
    `Subject: Welcome to the ${request.team} team, ${request.name}`,
    "",
    `Hello ${request.name}, we are glad you are joining the ${request.team} team as ${request.role}.`,
    ...(asked.length ? ["", ...asked] : []),
    "",
    `Start: ${startDateText} at ${startTime}`,
    ...(skip === "desk" ? [] : [`Desk: ${confirmations.deskNumber}`]),
    `At reception, ask for: ${request.buddy || "your hiring manager"}`,
    "",
    skip === "schedule" ? "First week:" : "## First week",
    "",
    ...String(firstWeekSchedule).split("\n").map((s) => s.trim()).filter(Boolean),
    "",
  ];
  await call.files.write("/welcome-email.md", enc(lines.join("\n")));
  return { outputs: {}, summary: `Welcome email for ${request.name}.` };
}
