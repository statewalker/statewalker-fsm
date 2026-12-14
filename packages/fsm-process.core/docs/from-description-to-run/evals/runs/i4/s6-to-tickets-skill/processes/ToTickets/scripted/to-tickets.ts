// Scripted stand-ins for the ToTickets agent states. Each decides only from what the real agent
// reads: the request, the reference, the repo path, the tracker command and the rejection reason.
// The fakes' contents come from repo.json and tracker.json (fixtures/setup.sh builds the fakes from them).
import repo from "./repo.json";
import tracker from "./tracker.json";

type Call = {
  prompt: string;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Ticket = { id: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const readOr = async (call: Call, p: string) => {
  try { return await text(call.files.read(p)); } catch { return ""; }
};
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const rejection = (prompt: string) => {
  const i = prompt.indexOf("Your previous attempt was rejected");
  return i < 0 ? "" : prompt.slice(i, i + 600);
};
const issueId = (ref: string) => /^#?(\d+)$/.exec(ref)?.[1] ?? /issues\/(\d+)/.exec(ref)?.[1];
const files = (repo as { files: Record<string, string> }).files;

export async function FetchReference(call: Call) {
  const ref: string = input(call.prompt, "request")?.reference ?? "";
  const id = issueId(ref);
  if (id) {
    const issue = tracker.issues.find((x) => String(x.id) === id);
    if (!issue) throw new Error(`issue ${ref} does not exist on the tracker`);
    const body = `# #${issue.id} ${issue.title}\n\n${issue.body}\n\n## Comments\n\n${issue.comments.map((c) => `- ${c}`).join("\n")}\n`;
    await call.files.write("/reference.md", enc(body));
    return { outputs: { referenceKind: "issue", parentIssue: String(issue.id) }, summary: `issue ${issue.id}` };
  }
  const spec = files[ref.replace(/^\.?\//, "")];
  if (spec === undefined) throw new Error(`spec ${ref} is not in the repository`);
  await call.files.write("/reference.md", enc(spec));
  return { outputs: { referenceKind: "spec", parentIssue: "" }, summary: `spec ${ref}` };
}

export async function ExploreCode(call: Call) {
  const root: string = input(call.prompt, "repo") ?? "";
  if (/no-such-repo/.test(root)) throw new Error(`repository ${root} does not exist`);
  const glossary = files["CONTEXT.md"].split("\n").filter((l) => l.startsWith("- "));
  const adrs = Object.keys(files).filter((f) => f.startsWith("docs/adr/")).map((f) => `- ${files[f].split("\n")[0].replace(/^# /, "")}`);
  const body = [
    "## Glossary", ...glossary, "",
    "## ADRs", ...adrs, "",
    "## Prefactoring",
    "- Cart loading in the orders service takes only an id; give it a shopper so saved carts can be listed per shopper.",
    "",
  ].join("\n");
  await call.files.write("/exploration.md", enc(body));
  return { outputs: { prefactors: 1 }, summary: "explored" };
}

function draft(work: string, reason: string): Ticket[] {
  const crit = (s: string) => [s, "Covered by an end-to-end test"];
  if (/\b(rename|retype)\b/i.test(work)) {
    return [
      { id: 1, kind: "expand", title: "Expand: add the new cart total field beside the old one", blockedBy: [], delivers: "Both forms exist; nothing breaks.", criteria: crit("Old and new forms both readable") },
      { id: 2, kind: "migrate", title: "Migrate the orders service to the new field", blockedBy: [1], delivers: "The orders service uses only the new form; CI green.", criteria: crit("No orders-service caller uses the old form") },
      { id: 3, kind: "migrate", title: "Migrate the web app to the new field", blockedBy: [1], delivers: "The web app uses only the new form; CI green.", criteria: crit("No web caller uses the old form") },
      { id: 4, kind: "contract", title: "Contract: delete the old cart total field", blockedBy: [2, 3], delivers: "The old form is gone.", criteria: crit("The old form no longer exists") },
    ];
  }
  const tickets: Ticket[] = [
    { id: 1, kind: "prefactor", title: "Prefactor: load carts per shopper", blockedBy: [], delivers: "Carts can be loaded for a shopper, behaviour unchanged.", criteria: crit("Existing cart pages behave as before") },
    { id: 2, kind: "slice", title: "Save the current cart", blockedBy: [1], delivers: "A signed-in shopper saves the cart and sees it confirmed.", criteria: crit("A saved cart survives a reload") },
    { id: 3, kind: "slice", title: "List and restore saved carts", blockedBy: [2], delivers: "A shopper lists saved carts and restores one, merged into the current cart.", criteria: crit("Restoring merges items into the current cart") },
  ];
  if (/cannot be untangled/i.test(work) || (/mutually dependent/i.test(work) && !reason)) {
    tickets[1].blockedBy = [1, 3]; // save needs restore and restore needs save: a cycle
  }
  if (/split|too coarse/i.test(reason)) {
    tickets[2] = { ...tickets[2], title: "List saved carts", delivers: "A shopper sees the list of saved carts.", criteria: crit("Saved carts are listed newest first") };
    tickets.push({ id: 4, kind: "slice", title: "Restore a saved cart", blockedBy: [3], delivers: "A shopper restores a saved cart, merged into the current cart.", criteria: crit("Restoring merges items into the current cart") });
  } else if (/merge|too fine/i.test(reason)) {
    tickets.splice(1, 2, { id: 2, kind: "slice", title: "Save, list and restore carts", blockedBy: [1], delivers: "Saved carts end to end.", criteria: crit("Save, list, restore work end to end") });
  }
  return tickets;
}

export async function DraftSlices(call: Call) {
  const request = input(call.prompt, "request") ?? {};
  const round = input(call.prompt, "round") ?? 1;
  const work = `${request.plan ?? ""}\n${await readOr(call, "/reference.md")}`;
  if (!work.trim()) throw new Error("there is nothing to break down");
  const tickets = draft(work, rejection(call.prompt));
  const featureSlug = /\b(rename|retype)\b/i.test(work) ? "cart-total-rename" : "saved-carts";
  const list = tickets
    .map((t) => `${t.id}. **${t.title}**\n   - Blocked by: ${t.blockedBy.length ? t.blockedBy.join(", ") : "None"}\n   - What it delivers: ${t.delivers}`)
    .join("\n");
  await call.files.write("/breakdown.md", enc(`${list}\n`));
  return { outputs: { tickets, featureSlug, draftedRound: round }, summary: `${tickets.length} tickets, round ${round}` };
}

export async function PublishTracker(call: Call) {
  const cli: string = input(call.prompt, "trackerCli") ?? "";
  if (!/(^|\/)tracker\.sh$/.test(cli)) throw new Error(`the tracker command ${cli || "(none)"} cannot be run`);
  const tickets: Ticket[] = input(call.prompt, "tickets") ?? [];
  const done = new Set<number>();
  const published: { ticket: number; issue: number }[] = [];
  let next = tracker.next;
  while (published.length < tickets.length) {
    const t = tickets.find((x) => !done.has(x.id) && x.blockedBy.every((b) => done.has(b)));
    if (!t) throw new Error("the blocking edges form a cycle");
    done.add(t.id);
    published.push({ ticket: t.id, issue: next++ });
  }
  return { outputs: { published }, summary: `${published.length} issues` };
}
