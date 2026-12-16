// Scripted stand-ins of ToTickets' agent states. They read only what the real agent reads: their
// inputs, their files, and the fakes (fake.json is the source fixtures/setup.sh builds the fakes from).
import fake from "./fake.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const read = async (call: Call, p: string) => {
  let s = "";
  const d = new TextDecoder();
  try { for await (const c of call.files.read(p)) s += d.decode(c, { stream: true }); } catch { return ""; }
  return s;
};
const repo = fake.repo as Record<string, string>;

export async function Gather(call: Call) {
  const plan: string = call.inputs.plan ?? "";
  const ref: string = (call.inputs.reference ?? "").trim();
  let text = `# Plan\n\n${plan || "(none)"}\n`;
  let parentIssue = "none";
  if (ref) {
    const m = /^#?(\d+)$/.exec(ref);
    if (m) {
      const issue = fake.tracker.find((i) => i.number === Number(m[1]));
      if (!issue) throw new Error(`issue ${ref} not found`);
      text += `\n# Reference: ${ref}\n\n${issue.title}\n\n${issue.body}\n\n## Comments\n\n${issue.comments.map((c) => `- ${c.author}: ${c.body}`).join("\n")}\n`;
      parentIssue = String(issue.number);
    } else {
      if (!(ref in repo)) throw new Error(`${ref} not found in the repository`);
      text += `\n# Reference: ${ref}\n\n${repo[ref]}`;
    }
  }
  await call.files.write("/context.md", enc(text));
  return { outputs: { parentIssue }, summary: `context gathered${ref ? ` from ${ref}` : ""}` };
}

export async function Explore(call: Call) {
  const glossary = repo["CONTEXT.md"].split("\n").filter((l) => l.startsWith("- ")).join("\n");
  const adrs = Object.keys(repo).filter((p) => p.startsWith("docs/adr/")).map((p) => `- ${repo[p].split("\n")[0].replace(/^# /, "")}`).join("\n");
  const context = await read(call, "/context.md");
  const prefactor = /rename/i.test(context)
    ? "None: the rename is a wide refactor, sequenced expand–contract."
    : "- The entries query is inlined in the statement page: extract a statement query the page and the export share.";
  await call.files.write("/exploration.md", enc(`## Glossary\n\n${glossary}\n\n## ADRs\n\n${adrs}\n\n## Prefactoring\n\n${prefactor}\n`));
  return { outputs: {}, summary: "explored" };
}

type T = { number: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };
const t = (number: number, title: string, kind: string, blockedBy: number[], delivers: string): T => ({
  number, title, kind, blockedBy, delivers, criteria: [`${delivers} works end to end`, "Covered by a test"],
});

// The judgments a real agent makes, keyed by what the context asks for.
export async function Draft(call: Call) {
  const context = await read(call, "/context.md");
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  let slug = "csv-export";
  let tickets: T[];
  if (/circular/i.test(context)) {
    // The plan's dependencies go round in a circle: the breakdown keeps the cycle every time.
    slug = "circular-plan";
    tickets = [t(1, "Post an Entry with a category", "slice", [2], "An Entry is posted with a category"),
               t(2, "Manage categories", "slice", [1], "Categories are created and listed")];
  } else if (/rename/i.test(context)) {
    slug = "amount-in-cents";
    const fixed = /every migrate/i.test(reason);
    tickets = [t(1, "Expand: add amount_cents beside amount", "expand", [], "Entries carry amount_cents beside amount"),
               t(2, "Migrate statements to amount_cents", "migrate", [1], "Statements read amount_cents"),
               t(3, "Migrate reports to amount_cents", "migrate", [1], "Reports read amount_cents"),
               t(4, "Contract: drop amount", "contract", fixed ? [2, 3] : [2], "Only amount_cents remains")];
  } else if (/split/i.test(reason)) {
    tickets = [t(1, "Extract the statement query", "prefactor", [], "The statement page reads entries through one statement query"),
               t(2, "Download a Statement as CSV", "slice", [1], "An account holder downloads last month's Statement as CSV"),
               t(3, "Name the CSV after account and Period", "slice", [2], "The file is named <account>-<from>-<to>.csv"),
               t(4, "Choose the Period of the export", "slice", [2], "An account holder picks from and to")];
  } else {
    tickets = [t(1, "Extract the statement query", "prefactor", [], "The statement page reads entries through one statement query"),
               t(2, "Download a Statement as CSV", "slice", [1], "An account holder downloads last month's Statement as CSV, named after account and Period"),
               t(3, "Choose the Period of the export", "slice", [2], "An account holder picks from and to")];
  }
  const title = (n: number) => tickets.find((x) => x.number === n)?.title;
  const md = tickets.map((x) => `${x.number}. **${x.title}**\n   - Blocked by: ${x.blockedBy.length ? x.blockedBy.map((b) => `${b} (${title(b)})`).join(", ") : "None (can start immediately)"}\n   - What it delivers: ${x.delivers}\n`).join("\n");
  await call.files.write("/breakdown.md", enc(`# Proposed tickets\n\n${md}`));
  return { outputs: { tickets, featureSlug: slug }, summary: `${tickets.length} tickets` };
}

export async function PublishIssues(call: Call) {
  if (String(call.inputs.trackerDir ?? "").endsWith("/missing")) throw new Error("the tracker cannot be reached");
  const tickets: T[] = typeof call.inputs.tickets === "string" ? JSON.parse(call.inputs.tickets) : call.inputs.tickets;
  const first = Math.max(...fake.tracker.map((i) => i.number)) + 1;
  const issues = Object.fromEntries(tickets.map((x, i) => [String(x.number), first + i]));
  return { outputs: { issues }, summary: `${tickets.length} issues published` };
}
