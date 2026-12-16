// Stand-ins for the Section agents (Draft: the writer, Review: the reviewer), played offline.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try {
    for await (const c of chunks) s += d.decode(c, { stream: true });
  } catch {
    return undefined;
  }
  return s;
};

// The writer's slips, keyed by the heading: a wrong heading line once, or every time.
const WRITER_SLIPS: Record<string, "once" | "always"> = {
  "Why do tail latencies grow": "once",
  "Who owns the rollback": "always",
};
// The reviewer's judgments, keyed by the heading: how many fix rounds the section needs before the
// reviewer accepts it (99: never satisfied), or a verdict the reviewer garbles.
const FIX_ROUNDS_NEEDED: Record<string, number> = {
  "How does eviction work": 1,
  "What does the migration cost": 99,
};
const GARBLED: Record<string, "once" | "always"> = {
  "Which metrics matter": "once",
  "Where do retries belong": "always",
};

export async function Draft(call: Call) {
  const { heading, bullets, audience, previous, changes } = call.inputs as Record<string, string>;
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  const current = await text(call.files.read("/section.md"));
  const body = (t: string) => t.replace(/^.*\n/, "");
  let out: string;
  if (/reviewer asked for fixes/.test(reason) && current) {
    out = `${current.trimEnd()}\n\nRevised: ${reason.replace(/^.*?\): /, "")}\n`;
  } else if (changes && previous) {
    out = `${previous.trimEnd()}\n\nChanged on request: ${changes}\n`;
  } else {
    const points = String(bullets).split("\n").filter(Boolean);
    out = `## ${heading}\n\nFor ${audience}: ${heading.toLowerCase()}.\n\n${points.map((p) => `- ${p}: covered with an example.`).join("\n")}\n`;
  }
  const slip = WRITER_SLIPS[heading];
  const told = /must start with the line/.test(reason);
  if (slip === "always" || (slip === "once" && !told)) out = `# ${heading}\n${body(out)}`;
  else if (told && current) out = `## ${heading}\n${body(current)}`;
  await call.files.write("/section.md", enc(out));
  return { outputs: {}, summary: `Wrote ${heading}.` };
}

export async function Review(call: Call) {
  const { heading } = call.inputs as Record<string, string>;
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  const section = (await text(call.files.read("/section.md"))) ?? "";
  const garble = GARBLED[heading];
  if (garble === "always" || (garble === "once" && !/review is unusable/.test(reason)))
    return { outputs: { verdict: "looks fine to me" }, summary: "garbled" };
  const revisions = section.split("\nRevised: ").length - 1;
  const needed = FIX_ROUNDS_NEEDED[heading] ?? 0;
  if (revisions < needed)
    return {
      outputs: { verdict: "fix", notes: `Round ${revisions + 1}: add a concrete example of ${heading.toLowerCase()}` },
      summary: "fix",
    };
  return { outputs: { verdict: "accept", notes: "" }, summary: "accept" };
}
