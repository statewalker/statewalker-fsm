// Scripted stand-ins of ToTickets' agent states. They read only what the real agent reads (the
// declared inputs and the prompt) and play the fake in fake.json (the same JSON fixtures/setup.sh
// builds the fake repository and tracker from). Their judgments sit in tables keyed by the request.
import fake from "./fake.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Ticket = { n: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = ""; const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const repo = fake.repo as Record<string, string>;

export async function Gather(call: Call) {
  const request = String(call.inputs.request ?? "");
  const reference = String(call.inputs.reference ?? "").trim();
  let section = "";
  let kind = "none";
  let parentIssue: string | undefined;
  if (reference) {
    const num = /^#?(\d+)$/.exec(reference)?.[1] ?? /\/issues\/(\d+)$/.exec(reference)?.[1];
    if (num) {
      const issue = fake.issues.find((i) => String(i.number) === num);
      if (!issue || !call.inputs.trackerPath) throw new Error(`issue #${num} not found`);
      section = `## Reference\n\n#${num}: ${issue.title}\n\n${issue.body}\n\n### Comments\n\n${issue.comments.map((c) => `- ${c}`).join("\n")}\n`;
      kind = "issue"; parentIssue = num;
    } else {
      const spec = repo[reference];
      if (!spec) throw new Error(`${reference} not found in the repository`);
      section = `## Reference\n\n${spec}\n### Comments\n\nNone (a file has no comments).\n`;
      kind = "spec";
    }
  }
  await call.files.write("/context.md", enc(`# Context\n\n## Request\n\n${request}\n\n${section}`));
  return { outputs: { referenceKind: kind, ...(parentIssue ? { parentIssue } : {}) }, summary: `Context gathered (${kind}).` };
}

export async function Explore(_call: Call) {
  const glossary = repo["CONTEXT.md"].split("\n").filter((l) => l.startsWith("- ")).join("\n");
  const adrs = Object.entries(repo).filter(([p]) => p.startsWith("docs/adr/")).map(([, t]) => `- ${t.split("\n")[0].replace(/^# /, "")}`).join("\n");
  await call_write(_call, "/exploration.md",
    `# Exploration\n\n## Glossary\n\n${glossary}\n\n## ADRs\n\n${adrs}\n\n## Prefactoring\n\n- The row formatter is written for HTML only: extract a format-neutral invoice-row formatter before adding a CSV writer.\n`);
  return { outputs: {}, summary: "Explored." };
}
const call_write = (call: Call, p: string, s: string) => call.files.write(p, enc(s));

const t = (n: number, title: string, kind: string, blockedBy: number[], delivers: string, criteria: string[]): Ticket =>
  ({ n, title, kind, blockedBy, delivers, criteria });

// The breakdowns a real agent would draft, keyed by the request, first and revised.
const CSV_REQUEST = "Let account owners export a statement as CSV from the statement page.";
const csvFirst = [
  t(1, "Extract a format-neutral invoice-row formatter", "prefactor", [], "Statement rows are formatted by one formatter the page and an export can share; the page looks the same.", ["The statement page renders exactly as before", "The formatter has tests for cents and statuses"]),
  t(2, "Download a statement as CSV", "slice", [1], "An account owner clicks Export CSV on a statement and, once the background export job finishes, downloads a CSV with one row per invoice.", ["The export runs as a background job", "The CSV has number, date, amount and status per invoice"]),
  t(3, "Email the monthly statement export", "slice", [2], "An account owner opts in and receives the statement CSV by email each month.", ["Opted-in accounts get one email per month with the CSV attached"]),
];
const csvSplit = [
  csvFirst[0],
  t(2, "Start a statement CSV export job", "slice", [1], "An account owner clicks Export CSV and sees the export job running on the statement page.", ["The export runs as a background job", "The page shows the job's progress"]),
  t(3, "Download the finished statement CSV", "slice", [2], "When the job is done the owner downloads a CSV with one row per invoice.", ["The CSV has number, date, amount and status per invoice"]),
  t(4, "Email the monthly statement export", "slice", [3], "An account owner opts in and receives the statement CSV by email each month.", ["Opted-in accounts get one email per month with the CSV attached"]),
];
const csvMerged = [
  csvFirst[0],
  t(2, "Download a statement as CSV, monthly by email too", "slice", [1], "An account owner downloads a statement as CSV and can opt in to receive it monthly by email.", ["The export runs as a background job", "Opted-in accounts get the CSV by email monthly"]),
];
const RENAME_REQUEST = "Rename customerId to accountId everywhere: the column, the API field and every caller.";
const rename = [
  t(1, "Expand: add accountId beside customerId", "expand", [], "Invoices carry both accountId and customerId, kept equal; nothing breaks.", ["Both fields are written and read back equal", "CI is green"]),
  t(2, "Migrate billing to accountId", "migrate", [1], "Billing reads and writes accountId only.", ["No billing caller uses customerId", "CI is green"]),
  t(3, "Migrate statements and jobs to accountId", "migrate", [1], "Statements and background jobs read and write accountId only.", ["No statement or job caller uses customerId", "CI is green"]),
  t(4, "Contract: remove customerId", "contract", [2, 3], "customerId is gone from the column, the API and the code.", ["No reference to customerId remains", "CI is green"]),
];
const IMPORT_REQUEST = "Let account owners import their invoices from a CSV file.";
const importFixed = [
  t(1, "Parse an invoice CSV into a preview", "slice", [], "An owner uploads a CSV and sees the invoices it would import.", ["Rows with errors are flagged in the preview"]),
  t(2, "Import the previewed invoices", "slice", [1], "The owner confirms the preview and the invoices appear on the statement.", ["Imported amounts are stored in cents"]),
];
// First draft numbers the import before the preview it needs (a blocker numbered after the ticket it gates).
const importWrong = [
  t(1, "Import the previewed invoices", "slice", [2], importFixed[1].delivers, importFixed[1].criteria),
  t(2, "Parse an invoice CSV into a preview", "slice", [], importFixed[0].delivers, importFixed[0].criteria),
];
const SYNC_REQUEST = "Sync invoices with the bank feed both ways.";
// Every draft makes the push and the pull block each other: a cycle, never numbered blockers first.
const syncCycle = [
  t(1, "Push paid invoices to the bank feed", "slice", [2], "Invoices marked paid show in the bank feed.", ["A paid invoice appears in the feed"]),
  t(2, "Pull bank payments onto invoices", "slice", [1], "Payments from the bank mark invoices paid.", ["A bank payment marks its invoice paid"]),
];
const PDF_REQUEST = "Let account owners export a statement as PDF from the statement page.";
const pdf = [
  t(1, "Render a statement as PDF", "slice", [], "An account owner downloads a statement as a PDF built by a background job.", ["The PDF lists every invoice with its amount"]),
  t(2, "Brand the statement PDF", "slice", [1], "The PDF carries the account's logo and address.", ["Logo and address show on page one"]),
];

function draftFor(request: string, reason: string | undefined): { tickets: Ticket[]; slug: string } {
  switch (request) {
    case RENAME_REQUEST: return { tickets: rename, slug: "rename-customer-id-to-account-id" };
    case IMPORT_REQUEST: return { tickets: reason ? importFixed : importWrong, slug: "invoice-csv-import" };
    case SYNC_REQUEST: return { tickets: syncCycle, slug: "bank-feed-sync" };
    case PDF_REQUEST: return { tickets: pdf, slug: "statement-pdf-export" };
    default: {
      const tickets = reason && /split/i.test(reason) ? csvSplit : reason && /merge/i.test(reason) ? csvMerged : csvFirst;
      return { tickets, slug: "statement-csv-export" };
    }
  }
}

export async function Draft(call: Call) {
  const { tickets, slug } = draftFor(String(call.inputs.request ?? ""), reasonOf(call.prompt));
  const list = tickets.map((x) =>
    `${x.n}. **Title:** ${x.title}\n   **Blocked by:** ${x.blockedBy.length ? x.blockedBy.join(", ") : "None"}\n   **What it delivers:** ${x.delivers}`).join("\n");
  await call.files.write("/breakdown.md", enc(`# Proposed tickets: ${slug}\n\n${list}\n`));
  return { outputs: { tickets, slug }, summary: `${tickets.length} tickets.` };
}

export async function PublishIssues(call: Call) {
  const raw = call.inputs.tickets;
  const tickets: Ticket[] = typeof raw === "string" ? JSON.parse(raw) : raw;
  const parent = call.inputs.parentIssue ? String(call.inputs.parentIssue).replace(/\D/g, "") : "";
  const label = String(call.inputs.readyLabel ?? "ready-for-agent");
  const ids: Record<string, string> = {};
  const lines: string[] = [];
  let next = fake.nextIssue;
  for (const x of tickets) {
    // The PDF branding issue is refused by the tracker in this table (a create that did not happen).
    if (x.title === "Brand the statement PDF") { lines.push(`create refused for ticket ${x.n} (${x.title})`); continue; }
    const id = String(next++);
    ids[String(x.n)] = id;
    lines.push(`created #${id} for ticket ${x.n}: ${x.title}`);
    for (const b of x.blockedBy) lines.push(`block #${id} by #${ids[String(b)]}`);
    if (parent) lines.push(`sub-issue #${id} of #${parent}`);
    lines.push(`label #${id} ${label}`);
  }
  await call.files.write("/published.md", enc(lines.join("\n") + "\n"));
  return { outputs: { issueIds: ids }, summary: `${Object.keys(ids).length} issues.` };
}
