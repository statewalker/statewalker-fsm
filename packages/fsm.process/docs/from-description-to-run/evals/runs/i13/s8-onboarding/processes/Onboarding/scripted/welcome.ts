// Stand-in of WriteWelcome. Its judgments are keyed by the new hire's name (an input the real agent
// also reads): "Ada Lapse" forgets the desk number in a first draft, "Bob Lapse" always forgets it.
// Feedback asking for "parking" is ignored once (the draft comes back unchanged), then applied when
// the check sends it back.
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
const FORGETS_DESK: Record<string, "once" | "always"> = { "Ada Lapse": "once", "Bob Lapse": "always" };

export async function WriteWelcome(call: Call) {
  const { request = {}, startDate, startTime, deskNumber, receptionContact, feedback } = call.inputs;
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const checkSentBack = reason?.startsWith("Check:") ?? false;
  let previous = "";
  try {
    previous = await text(call.files.read("/welcome.md"));
  } catch {
    previous = "";
  }
  const write = (s: string) => call.files.write("/welcome.md", [new TextEncoder().encode(s)]);
  if (previous && feedback && /parking/i.test(feedback) && !checkSentBack) {
    await write(previous); // ignores the feedback once
    return { outputs: {}, summary: "Rewrote the draft unchanged." };
  }
  const forget = FORGETS_DESK[request.name];
  const omitDesk = forget === "always" || (forget === "once" && !checkSentBack);
  const lines = [
    `# Welcome to the ${request.team} team, ${request.name}!`,
    "",
    `Your first day as ${request.role} is ${startDate}, starting at ${startTime}.`,
    "",
    ...(omitDesk ? [] : [`- Your desk: ${deskNumber}`]),
    `- At reception, ask for: ${receptionContact}`,
    "",
    "## First week",
    "",
    "- Monday: welcome, laptop and accounts, meet your buddy (proposal)",
    "- Tuesday: team introductions (proposal)",
    "- Wednesday: first tasks with your buddy (proposal)",
    "- Thursday: first tasks (proposal)",
    "- Friday: onboarding survey (proposal)",
    "",
  ];
  if (feedback) lines.push(`Changes from your manager: ${feedback}`, "");
  await write(lines.join("\n"));
  return { outputs: {}, summary: omitDesk ? "A draft without the desk number." : "A complete draft." };
}
