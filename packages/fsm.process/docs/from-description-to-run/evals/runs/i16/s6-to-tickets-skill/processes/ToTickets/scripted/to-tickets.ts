// ToTickets' stand-ins, exported under the state's name. They decide only from what the real agent also gets,
// and read the fake through world.json (its source: fixtures/setup.sh writes the fake from it).
import world from "./world.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type T = { n: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[]; layers: string[]; verify: string };
const W = world as any;
const enc = (s: string) => [new TextEncoder().encode(s)];
const last = (p: unknown) => String(p ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const issueOf = (ref: unknown) => { const m = /^#?(\d+)$|\/issues\/(\d+)\b/.exec(String(ref ?? "").trim()); return m ? Number(m[1] ?? m[2]) : undefined; };

export async function Gather(call: Call) {
  const ref = call.inputs.reference;
  const num = issueOf(ref);
  if (num !== undefined) {
    const issue = W.tracker[call.inputs.trackerRepo]?.issues?.[String(num)];
    if (!issue) throw new Error(`issue #${num} not found on ${call.inputs.trackerRepo}`);
    const comments = issue.comments.length ? issue.comments.map((c: any) => `- ${c.author}: ${c.body}`).join("\n") : "- none";
    await call.files.write("/context.md", enc(`## Body\n\n# ${issue.title}\n\n${issue.body}\n\n## Comments\n\n${comments}\n`));
    return { outputs: {}, summary: `Read issue #${num}.` };
  }
  const doc = W.docs[last(ref)];
  if (doc === undefined) throw new Error(`cannot read ${ref}`); // the real agent could not either
  await call.files.write("/context.md", enc(`## Body\n\n${doc}\n`));
  return { outputs: {}, summary: `Read ${last(ref)}.` };
}

export async function Explore(call: Call) {
  const e = W.standIn.explore[last(call.inputs.codebase)];
  if (!e) throw new Error(`cannot read the codebase ${call.inputs.codebase}`);
  const sec = (h: string, xs: string[]) => `## ${h}\n\n${xs.length ? xs.map((x) => `- ${x}`).join("\n") : "- none"}\n`;
  await call.files.write("/exploration.md", enc([sec("Glossary", e.glossary), sec("ADRs", e.adrs), sec("Prefactoring", e.prefactor)].join("\n")));
  return { outputs: {}, summary: "Explored." };
}

const t = (n: number, title: string, kind: string, blockedBy: number[], delivers: string, layers: string[] = []): T =>
  ({ n, title, kind, blockedBy, delivers, criteria: [`${delivers} works end to end`], layers, verify: `Demo: ${delivers.toLowerCase()}` });

// Judgments keyed by the request, exactly: each request is one path's input.
const DRAFTS: Record<string, { feature: string; first: T[]; fixed?: T[] }> = {
  "Let customers export their order history as CSV, filtered by date range.": {
    feature: "order-export",
    first: [
      t(1, "Extract the order history reader", "prefactor", [], "The account page reads orders through an order history reader, unchanged for the customer", ["api", "tests"]),
      t(2, "Download order history as CSV", "slice", [1], "A customer downloads every order as a CSV file from the account page", ["api", "ui", "tests"]),
      t(3, "Limit the export to a date range", "slice", [2], "A customer picks a date range and the CSV holds only those orders", ["api", "ui", "tests"]),
    ],
  },
  "Saved baskets, as issue #12 describes.": {
    feature: "saved-baskets",
    first: [
      t(1, "Save a basket for later", "slice", [], "A customer saves the current basket and sees it listed", ["schema", "api", "ui", "tests"]),
      t(2, "Restore a saved basket", "slice", [1], "A customer restores a saved basket into the current one", ["api", "ui", "tests"]),
      t(3, "Share a saved basket", "slice", [1, 2], "A customer shares a saved basket by link and the recipient can restore it", ["api", "ui", "tests"]),
    ],
  },
  "Rename Customer.zip to Customer.postalCode across the codebase.": {
    feature: "postal-code-rename",
    // The first draft forgets that the contract waits for every batch; it follows the check's reason.
    first: [
      t(1, "Add Customer.postalCode beside Customer.zip", "expand", [], "Both names read and write the same value; nothing breaks"),
      t(2, "Migrate the orders package to postalCode", "migrate", [1], "Orders use postalCode; CI green"),
      t(3, "Migrate the billing package to postalCode", "migrate", [1], "Billing uses postalCode; CI green"),
      t(4, "Remove Customer.zip", "contract", [3], "No caller uses zip and it is gone"),
    ],
    fixed: [
      t(1, "Add Customer.postalCode beside Customer.zip", "expand", [], "Both names read and write the same value; nothing breaks"),
      t(2, "Migrate the orders package to postalCode", "migrate", [1], "Orders use postalCode; CI green"),
      t(3, "Migrate the billing package to postalCode", "migrate", [1], "Billing uses postalCode; CI green"),
      t(4, "Remove Customer.zip", "contract", [2, 3], "No caller uses zip and it is gone"),
    ],
  },
  // The honest case the check refuses every time: two parts that each wait for the other.
  "Rebuild checkout and payments together, each needing the other first.": {
    feature: "checkout-payments",
    first: [
      t(1, "Rebuild checkout", "slice", [2], "A customer checks out on the new flow", ["api", "ui", "tests"]),
      t(2, "Rebuild payments", "slice", [1], "A customer pays on the new provider", ["api", "ui", "tests"]),
    ],
  },
};

// A user's "merge" feedback merges the last two tickets, again each time it is asked.
function merge(ts: T[]): T[] {
  if (ts.length < 2) return ts;
  const [a, b] = ts.slice(-2);
  const m: T = { ...a, title: `${a.title} and ${b.title.charAt(0).toLowerCase()}${b.title.slice(1)}`, delivers: `${a.delivers}; ${b.delivers}`, criteria: [...a.criteria, ...b.criteria] };
  return [...ts.slice(0, -2), m];
}

export async function Draft(call: Call) {
  const entry = DRAFTS[String(call.inputs.request ?? "")];
  if (!entry) throw new Error("no stand-in breakdown for this request");
  const reason = reasonOf(call.prompt);
  let tickets = reason?.startsWith("Check:") && entry.fixed ? entry.fixed : entry.first;
  const feedback = String(call.inputs.feedback ?? "");
  if (/merge/i.test(feedback)) {
    // Keeps earlier changes: a repeated "merge" merges again from the previous breakdown, read from inputs as the agent would.
    const prev = Array.isArray(call.inputs.ticketList) ? call.inputs.ticketList : undefined;
    tickets = merge(prev ?? tickets);
  }
  return { outputs: { feature: entry.feature, tickets }, summary: `${tickets.length} tickets.` };
}

export async function PostIssues(call: Call) {
  const repo = call.inputs.trackerRepo;
  const fake = W.tracker[repo];
  if (!fake) throw new Error(`cannot reach the tracker ${repo}`);
  const parent = issueOf(call.inputs.reference);
  const drafts: any[] = call.inputs.issueDrafts ?? [];
  const num = new Map<number, number>();
  drafts.forEach((d, i) => num.set(Number(d.n), fake.next + i)); // published in number order: ids as the tracker gives them
  const reason = reasonOf(call.prompt);
  const round = reason?.startsWith("Check:") ? 2 : 1;
  const slips = Number(W.standIn.recordSlips[repo] ?? 0);
  const issues = drafts.map((d) => ({
    n: d.n, number: num.get(Number(d.n)), blockedBy: (d.blockedBy as number[]).map((b) => num.get(Number(b))),
    ...(parent !== undefined ? { parent } : {}),
  }));
  if (round <= slips && issues.length > 1) issues[issues.length - 1].blockedBy = []; // a record that forgot an edge
  const edges = fake.native ? "native" : "text";
  const lines = issues.map((i) => `#${i.number} ${drafts.find((d) => d.n === i.n)?.title} (blocked by: ${i.blockedBy.length ? i.blockedBy.map((b) => `#${b}`).join(", ") : "none"})`);
  await call.files.write("/posted.md", enc(`${lines.join("\n")}\n`));
  return { outputs: { issues, edges }, summary: `${issues.length} issues on ${repo}, edges ${edges}.` };
}
