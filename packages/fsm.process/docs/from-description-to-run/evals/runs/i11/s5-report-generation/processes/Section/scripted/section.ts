// Stand-ins for Section's agents. The reviewer's judgment is a table keyed by the exact heading
// (from the outline, which the real reviewer also reads): one heading needs one fix round, one is
// never good enough (the two-round bound), one gets an unusable verdict (the child fails).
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
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};

const FIX_ONCE = "What are the main risks";
const NEVER_GOOD = "What will it cost";
const UNUSABLE = "Who maintains it";

export async function Draft(call: Call) {
  const i = call.inputs;
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const bullets: string[] = Array.isArray(i.bullets) ? i.bullets : [];
  const parts = [`For ${i.audience}: ${i.question}`, "", ...bullets.map((b) => `- ${b}.`)];
  if (i.changes) parts.push("", `Changed as the requester asked: ${i.changes}`);
  if (reason) parts.push("", `Revised per review: ${reason}`);
  await call.files.write("/section.md", enc(parts.join("\n") + "\n"));
  return { outputs: {}, summary: reason ? "Revised draft." : "First draft." };
}

export async function Review(call: Call) {
  const heading = String(call.inputs.heading ?? "");
  let draft = "";
  try {
    draft = await text(call.files.read("/section.md"));
  } catch {
    draft = "";
  }
  let verdict = "accept";
  let notes = "";
  if (heading === FIX_ONCE && !/Revised per review/.test(draft)) {
    verdict = "fix";
    notes = "Name the two largest risks and how each is mitigated";
  } else if (heading === NEVER_GOOD) {
    verdict = "fix";
    notes = "Give the yearly cost in figures";
  } else if (heading === UNUSABLE) {
    verdict = "maybe";
  }
  await call.files.write("/review.md", enc(`Verdict: ${verdict}\n\n${notes}\n`));
  return { outputs: notes ? { verdict, notes } : { verdict }, summary: verdict };
}
