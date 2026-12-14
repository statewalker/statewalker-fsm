// Scripted stand-ins for the Section's writer and reviewer. The `reviewMode` parameter (a test knob)
// steers them: accept (accept at once), fixOnce (one fix, then accept), never (always fix: the loop
// reaches its limit), fail (the writer fails).
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };

const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

export async function Draft(call: Call) {
  if (input(call.prompt, "reviewMode") === "fail") throw new Error("The scripted writer was told to fail.");
  const heading = input(call.prompt, "heading") as string;
  const bullets = String(input(call.prompt, "bullets") ?? "").split("\n").filter(Boolean);
  const audience = input(call.prompt, "audience") as string;
  const fixes = (input(call.prompt, "fixes") as number | undefined) ?? 0;
  const change = (input(call.prompt, "change") as string | undefined) ?? "";
  const lines = [`## ${heading}`, "", ...bullets.map((b) => `${b}: explained for ${audience}.`)];
  if (change) lines.push("", `Rewritten on request: ${change}`);
  if (fixes > 0) lines.push("", `Revision ${fixes}: the reviewer's fixes are applied.`);
  await call.files.write("/section.md", [new TextEncoder().encode(`${lines.join("\n")}\n`)]);
  return { outputs: { draftedRound: fixes }, summary: `Draft ${fixes} of "${heading}".` };
}

export async function Review(call: Call) {
  const mode = (input(call.prompt, "reviewMode") as string | undefined) ?? "accept";
  const fixes = (input(call.prompt, "fixes") as number | undefined) ?? 0;
  const audience = input(call.prompt, "audience") as string;
  const fix = mode === "never" || (mode === "fixOnce" && fixes === 0);
  const notes = fix ? `- Round ${fixes + 1}: give a concrete example for ${audience}.` : "";
  return { outputs: { verdict: fix ? "fix" : "accept", notes, reviewedRound: fixes }, summary: fix ? "Fixes listed." : "Accepted." };
}
