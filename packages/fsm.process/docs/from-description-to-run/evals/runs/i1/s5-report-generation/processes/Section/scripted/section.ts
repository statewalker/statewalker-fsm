// Scripted stand-ins for Section's agent states. The reviewer's behaviour is set by markers in the
// heading, so the answers file (via the brief's questions) chooses each section's path:
//   "[fix once]"  -> one round of fixes, then accepted
//   "[stubborn]"  -> always asks for fixes: accepted as it is after two rounds, notes kept
//   otherwise     -> accepted at once
// A reworked section (feedback given) is accepted at once.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const text = (s: string) => [new TextEncoder().encode(s)];
const body = (heading: string, bullets: string, note: string) =>
  `## ${heading}\n\n${String(bullets).split("\n").map((b) => `${b}.`).join(" ")}${note ? `\n\n${note}` : ""}\n`;

export async function DraftSection(call: Call) {
  const heading = input(call.prompt, "heading") ?? "Section";
  const feedback = input(call.prompt, "feedback") ?? "";
  await call.files.write("/section.md", text(body(heading, input(call.prompt, "bullets") ?? "", feedback ? `(Reworked: ${feedback})` : "")));
  return { outputs: { revisions: 0 }, summary: "drafted" };
}

export async function ReviewSection(call: Call) {
  const heading: string = input(call.prompt, "heading") ?? "";
  const revisions: number = input(call.prompt, "revisions") ?? 0;
  const reworked = !!input(call.prompt, "feedback");
  const fix = !reworked && (heading.includes("[stubborn]") || (heading.includes("[fix once]") && revisions === 0));
  await call.files.write("/notes.md", text(fix ? `- Revision ${revisions}: add a concrete example for the audience.\n` : "No remaining notes.\n"));
  return { outputs: { verdict: fix ? "fix" : "accept", reviewedRevision: revisions }, summary: fix ? "needs fixes" : "accepted" };
}

export async function ReviseSection(call: Call) {
  const heading = input(call.prompt, "heading") ?? "Section";
  const revisions: number = input(call.prompt, "revisions") ?? 0;
  await call.files.write("/section.md", text(body(heading, input(call.prompt, "bullets") ?? "", `Example (revision ${revisions + 1}).`)));
  return { outputs: { revisions: revisions + 1 }, summary: `revision ${revisions + 1}` };
}
