// Talk's stand-ins, exported under the state's name: played by default, so runs are reproducible offline.
// A stand-in decides only from what the real agent also gets (call.inputs, its folder, the prompt), read as the agent would.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const enc = (s: string) => [new TextEncoder().encode(s)];

export async function Blurb(call: Call) {
  const p = call.inputs.proposal ?? {};
  // A reason arrives as "## How the previous visit ended\n\n<reason>\n\n<a fixed sentence>"; a check's starts with "Check: ".
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const abstract = String(p.abstract ?? "");
  // Keyed by the input, as the real agent reads it: a word about the listeners decides; "everyone" is the honest case the check refuses.
  let level = /beginner|first steps/i.test(abstract)
    ? "beginner"
    : /advanced|deep/i.test(abstract)
      ? "advanced"
      : "all";
  if (/everyone/i.test(abstract)) level = "everyone";
  else if (level === "all" && reason?.startsWith("Check:"))
    level = Number(p.minutes) > 30 ? "advanced" : "beginner"; // follows the reason
  // A repeated reason gets text that follows it again, never a counter line in the deliverable; a round that keeps
  // earlier changes would first read its previous output (call.files.read("/blurb.md")).
  const again = reason ? ` (revised: ${reason.slice(7, 60)})` : "";
  await call.files.write("/blurb.md", enc(`${p.title}: ${abstract}${again}\n\nLevel: ${level}\n`)); // the agent's folder: a leading /
  return { outputs: { level }, summary: `Level ${level}.` }; // every output variable the real agent could fill
}
