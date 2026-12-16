// Scripted stand-ins of the ToTickets agent states. They read only their inputs (and fake.json, the
// copy of the fakes setup.sh builds the repositories and the tracker from).
import fake from "./fake.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Ticket = { n: number; title: string; slug: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const enc = (s: string) => [new TextEncoder().encode(s)];
const previousReason = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const lastSegment = (p: unknown) => String(p ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
const readText = async (call: Call, p: string) => {
  try { let s = ""; const d = new TextDecoder(); for await (const c of call.files.read(p)) s += d.decode(c, { stream: true }); return s; } catch { return ""; }
};
const repos = fake.repos as Record<string, Record<string, string>>;

export async function Gather(call: Call) {
  const { request, reference, repo } = call.inputs;
  let section = "";
  if (reference) {
    const ref = String(reference).trim();
    if (/^#?\d+$/.test(ref)) {
      const issue = fake.tracker.issues.find((i) => i.id === Number(ref.replace("#", "")));
      if (!issue) throw new Error(`issue ${ref} not found`);
      section = `## Reference\n\nIssue #${issue.id}: ${issue.title}\n\n${issue.body}\n\n### Comments\n\n${issue.comments.map((c) => `- ${c}`).join("\n")}\n`;
    } else {
      const text = repos[lastSegment(repo)]?.[ref];
      if (text === undefined) throw new Error(`${ref} not found in the repository`);
      section = `## Reference\n\n${ref}:\n\n${text}`;
    }
  }
  await call.files.write("/context.md", enc(`# Work to break down\n\n${request}\n\n${section}`));
  return { outputs: {}, summary: reference ? `Read ${reference}.` : "Worked from the request." };
}

export async function Explore(call: Call) {
  const name = lastSegment(call.inputs.repo);
  const found = (fake.explore as Record<string, { glossary: string[]; adrs: string[]; prefactoring: string[] }>)[name] ?? { glossary: [], adrs: [], prefactoring: [] };
  const retried = previousReason(call.prompt) !== undefined;
  // legacy: the first exploration forgets the (empty) ADR section; bare: it always does.
  const skipAdrs = (name === "legacy" && !retried) || name === "bare";
  const list = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`).join("\n") : "None found");
  const text = [
    "## Glossary", list(found.glossary), "",
    ...(skipAdrs ? [] : ["## ADRs", list(found.adrs), ""]),
    "## Prefactoring", list(found.prefactoring), "",
  ].join("\n");
  await call.files.write("/exploration.md", enc(text));
  return { outputs: {}, summary: skipAdrs ? "Explored (no ADR section)." : "Explored." };
}

const t = (n: number, kind: string, title: string, blockedBy: number[], delivers: string): Ticket => ({
  n, kind, title, blockedBy, delivers,
  slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  criteria: [`${delivers.replace(/\.$/, "")} works end to end`, "Covered by a test through every layer"],
});

function draft(request: string, feedback: string, reason: string | undefined): { slug: string; tickets: Ticket[] } {
  if (/rename the customer_id column/i.test(request)) {
    const wrongOnce = reason === undefined; // the first draft forgets that the contract waits for every batch
    return { slug: "account-id-rename", tickets: [
      t(1, "expand", "Add account_id beside customer_id", [], "Both columns exist and are written together; nothing breaks."),
      t(2, "migrate", "Move billing to account_id", [1], "Billing reads and writes account_id only."),
      t(3, "migrate", "Move reports to account_id", [1], "Reports read account_id only."),
      t(4, "contract", "Drop customer_id", wrongOnce ? [2] : [2, 3], "The old column is gone and no caller remains."),
    ] };
  }
  if (/depend on each other/i.test(request)) {
    return { slug: "untangle-billing-reports", tickets: [
      t(1, "slice", "Reports read billing totals through an interface", [2], "Reports show totals without importing billing internals."),
      t(2, "slice", "Billing stops importing reports", [1], "Billing builds and ships without the reports module."),
    ] };
  }
  if (/csv export/i.test(request)) {
    const pre = t(1, "prefactor", "Extract one invoice query", [], "The invoice list and the invoice page load invoices through one shared query; behaviour unchanged.");
    if (/merge tickets 2 and 3/i.test(feedback))
      return { slug: "csv-export", tickets: [pre, t(2, "slice", "Export invoices as CSV, one or a date range", [1], "Finance downloads one invoice or every invoice of a date range as CSV.")] };
    if (/split ticket 3/i.test(feedback)) {
      const fromPerson = reason !== undefined && reason.trim() === feedback.trim(); // first revision: a dangling blocker
      return { slug: "csv-export", tickets: [
        pre,
        t(2, "slice", "Export one invoice as CSV", [1], "Finance downloads one invoice as CSV from its page."),
        t(3, "slice", "Choose a date range on the invoice list", [1], "Finance picks a date range and sees its invoices listed."),
        t(4, "slice", "Download the chosen date range as CSV", fromPerson ? [5] : [3], "Finance downloads every invoice of the chosen range as CSV."),
      ] };
    }
    return { slug: "csv-export", tickets: [
      pre,
      t(2, "slice", "Export one invoice as CSV", [1], "Finance downloads one invoice as CSV from its page."),
      t(3, "slice", "Export a date range of invoices as CSV", [1], "Finance downloads every invoice of a date range as CSV from the invoice list."),
    ] };
  }
  return { slug: "work", tickets: [t(1, "slice", "Deliver the request", [], "The requested behaviour works end to end.")] };
}

export async function Draft(call: Call) {
  const reason = previousReason(call.prompt);
  const work = `${call.inputs.request ?? ""}\n${await readText(call, "/context.md")}`; // the request and the gathered reference
  const { slug, tickets } = draft(work, String(call.inputs.feedback ?? ""), reason);
  const md = tickets.map((x) =>
    `${x.n}. **Title**: ${x.title}\n   **Blocked by**: ${x.blockedBy.length ? x.blockedBy.join(", ") : "None"}\n   **What it delivers**: ${x.delivers}`,
  ).join("\n");
  await call.files.write("/breakdown.md", enc(`# Proposed breakdown\n\n${md}\n`));
  return { outputs: { tickets, featureSlug: slug }, summary: `${tickets.length} tickets.` };
}

export async function PublishIssues(call: Call) {
  const tickets: Ticket[] = call.inputs.ticketList ?? [];
  const locked = /tracker-locked\/tracker\.mjs$/.test(String(call.inputs.trackerCli ?? "")); // the tracker refuses a second create
  const done = locked ? tickets.slice(0, 1) : tickets;
  const published = done.map((x, i) => ({ ticket: x.n, issue: `#${fake.tracker.nextId + i}` }));
  await call.files.write("/published.md", enc(published.map((p, i) => `${p.ticket}. ${done[i].title} → ${p.issue}`).join("\n") + "\n"));
  return { outputs: { published }, summary: locked ? "The tracker refused after the first issue." : `Published ${published.length} issues.` };
}
