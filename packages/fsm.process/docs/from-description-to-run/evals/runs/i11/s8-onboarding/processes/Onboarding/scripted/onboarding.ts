// The scripted stand-in of WriteWelcome. Its judgment is keyed by the new hire's name in the
// request: "Wrong Once" leaves the desk number out of the first draft, "Never Right" always does.
// A revision after the manager's changes keeps the previous draft and adds the change.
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

export async function WriteWelcome(call: Call) {
  const { request = {}, startDate, startTime, deskNumber, manager, feedback } = call.inputs;
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  let previous: string | undefined;
  try {
    previous = await text(call.files.read("/welcome.md"));
  } catch {
    previous = undefined;
  }
  let body: string;
  if (feedback && previous && reason?.startsWith("The manager asked for changes")) {
    body = `${previous.trimEnd()}\n\nRevised as asked: ${feedback}\n`;
  } else {
    const omitDesk = request.name === "Never Right" || (request.name === "Wrong Once" && reason === undefined);
    const buddy = request.buddy ? `meet your buddy ${request.buddy}` : "meet your buddy";
    body = [
      `# Welcome, ${request.name}!`,
      "",
      `You join the ${request.team} team as ${request.role} on ${startDate}. Please arrive at ${startTime}.`,
      omitDesk ? "Your desk is ready for you." : `Your desk is number ${deskNumber}.`,
      `At reception, ask for ${manager}.`,
      "",
      "## First-week schedule",
      "",
      "- Monday: laptop, accounts and a tour; " + buddy + ".",
      `- Tuesday: introductions to the ${request.team} team.`,
      "- Wednesday: first tasks in your role.",
      "- Thursday: pairing with the team.",
      "- Friday: first-week survey and a chat with your manager.",
      "",
    ].join("\n");
  }
  await call.files.write("/welcome.md", [new TextEncoder().encode(body)]);
  return { outputs: {}, summary: reason ? "A revised welcome email." : "A first welcome email." };
}
