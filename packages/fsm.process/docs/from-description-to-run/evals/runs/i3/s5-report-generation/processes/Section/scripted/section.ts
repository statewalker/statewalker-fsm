// Stand-ins for the Section process's agents. The writer covers each bullet; it cannot give
// figures on a first draft (it adds them when the reviewer asks), never has unpublished data
// (a TODO stays), and fails on confidential data. The reviewer asks to fix every TODO it reads.
type Call = {
  prompt: string;
  files: {
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
    read(p: string): AsyncIterable<Uint8Array>;
    exists(p: string): Promise<boolean>;
  };
};

const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const readText = async (call: Call, p: string) => {
  if (!(await call.files.exists(p))) return undefined;
  const dec = new TextDecoder();
  let s = "";
  for await (const chunk of call.files.read(p)) s += dec.decode(chunk, { stream: true });
  return s + dec.decode();
};

export async function Draft(call: Call) {
  const bullets = String(input(call.prompt, "bullets") ?? "").split("\n").filter(Boolean);
  const audience = input(call.prompt, "audience") ?? "the reader";
  const round = (input(call.prompt, "round") as number | undefined) ?? 0;
  const request = input(call.prompt, "request") as string | undefined;
  if (bullets.some((b) => /confidential/i.test(b))) {
    throw new Error("A bullet needs confidential data the writer has no access to.");
  }
  const lines = bullets.map((b) => {
    if (/unpublished/i.test(b)) return `TODO: the data for "${b}" is unpublished and not available.`;
    if (/figures|numbers/i.test(b) && round === 0) return `TODO: figures for "${b}".`;
    if (/figures|numbers/i.test(b)) return `For ${audience}: ${b} — the measured figures are 120 ms (p50) and 480 ms (p99).`;
    return `For ${audience}: ${b}.`;
  });
  const head = request ? [`(Rewritten at the requester's request: ${request})`] : [];
  const text = [...head, ...lines, `<!-- round ${round} -->`].join("\n\n");
  await call.files.write("/draft.md", enc(`${text}\n`));
  return { outputs: { draftedRound: round }, summary: `Draft for round ${round}.` };
}

export async function Review(call: Call) {
  const round = (input(call.prompt, "round") as number | undefined) ?? 0;
  const draft = await readText(call, "/draft.md");
  if (draft === undefined) throw new Error("draft.md is missing.");
  const todos = draft.split("\n").filter((l) => /^TODO:/.test(l.trim()));
  const verdict = todos.length ? "fix" : "accept";
  const notes = todos.map((t) => `Replace the placeholder: ${t.replace(/^TODO:\s*/, "")} (review round ${round})`).join("\n");
  return { outputs: { verdict, notes, reviewedRound: round }, summary: verdict };
}
