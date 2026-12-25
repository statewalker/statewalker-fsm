// Stand-in of WriteWelcome: a welcome email from the inputs. Judgments keyed by the new hire's name
// (exact match): "Wanda Once" omits the desk line on the first visit only, "Wes Wrong" always omits
// it, "Nora Nowrite" writes nothing (the agent fails).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};

const CASES: Record<string, "wrongOnce" | "alwaysWrong" | "noWrite"> = {
  "Wanda Once": "wrongOnce",
  "Wes Wrong": "alwaysWrong",
  "Nora Nowrite": "noWrite",
};

export async function WriteWelcome(call: Call) {
  const req = call.inputs.request ?? {};
  const kase = CASES[String(req.name ?? "")];
  if (kase === "noWrite" || !call.inputs.deskNumber) return { outputs: {}, summary: "Nothing written." };
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const omitDesk = kase === "alwaysWrong" || (kase === "wrongOnce" && reason === undefined);
  const whom = String(req.buddy ?? "").trim() || `the hiring manager of the ${req.team} team`;
  const feedback = String(call.inputs.feedback ?? "").trim();
  const lines = [
    `Dear ${req.name},`,
    "",
    `Welcome to the ${req.team} team as ${req.role}! Here is what you need for your first day.`,
    "",
    `Start time: ${call.inputs.startTime} on ${call.inputs.startDate}`,
    ...(omitDesk ? [] : [`Desk: ${call.inputs.deskNumber}`]),
    `Reception: ask for ${whom}`,
    "",
    "## First-week schedule",
    "- Monday: reception, laptop and accounts, meeting your buddy",
    `- Tuesday to Thursday: introductions in the ${req.team} team and first tasks`,
    "- Friday: a short survey about your first week",
    "",
    "This schedule is a proposal.",
    ...(feedback ? ["", `Revised as asked: ${feedback}`] : []),
    "",
    "People Operations",
    "",
  ];
  await call.files.write("/welcome.md", [new TextEncoder().encode(lines.join("\n"))]);
  return { outputs: {}, summary: omitDesk ? "A draft without the desk line." : "A welcome email." };
}
