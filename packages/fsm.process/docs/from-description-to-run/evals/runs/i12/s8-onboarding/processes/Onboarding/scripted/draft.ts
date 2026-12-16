// The scripted stand-in of Draft: writes the welcome email from the request, the desk number and the
// start time. A team named "Night Shift" gets a first draft without the desk line (the check sends it
// back once); a team named "Ghost" never gets one (the check fails three times). Feedback from the
// manager is applied as a line of practical notes.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};

export async function Draft(call: Call) {
  const req = call.inputs.request ?? {};
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const team = String(req.team ?? "");
  const dropDesk = team === "Ghost" || (team === "Night Shift" && !/lacks/.test(reason ?? ""));
  const feedback = String(call.inputs.feedback ?? "").trim();
  const lines = [
    `# Welcome to ${team}, ${req.name}`,
    "",
    `We are glad you are joining us as ${req.role}.`,
    "",
    `Start time: ${call.inputs.startTime}`,
    ...(dropDesk ? [] : [`Desk: ${call.inputs.deskNumber}`]),
    `At reception, ask for: ${req.managerName}`,
    "",
    "## First week",
    "",
    `- Monday: welcome, laptop and accounts${req.buddy ? `, meet your buddy ${req.buddy}` : ""}`,
    `- Tuesday: introduction to the ${team} team`,
    "- Wednesday: first tasks",
    "- Thursday: first tasks, continued",
    "- Friday: wrap-up and the first-week survey",
    ...(feedback ? ["", "## Practical notes", "", `- ${feedback}`] : []),
    "",
  ];
  await call.files.write("/welcome.md", [new TextEncoder().encode(lines.join("\n"))]);
  return { outputs: {}, summary: dropDesk ? "Draft without the desk line." : "Draft." };
}
