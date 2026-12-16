// Scripted stand-ins of ToTickets' agent states. They read only what the real agent reads (the
// state's input variables and files); the fakes' contents come from repo.json and tracker.json, which
// fixtures/setup.sh also writes into the fakes. The breakdowns are a table keyed by the request's topic.
import repo from "./repo.json";
import tracker from "./tracker.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Ticket = { n: number; slug: string; title: string; kind: string; delivers: string; criteria: string[]; blockedBy: number[] };

const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const files = (repo as { files: Record<string, string> }).files;
const issues = (tracker as { issues: { id: number; title: string; body: string; comments: { author: string; body: string }[] }[] }).issues;
const unreachable = (p: unknown) => !p || /\/missing$/.test(String(p));

export async function Gather(call: Call) {
  const { request, reference, repo: repoPath } = call.inputs;
  if (unreachable(repoPath)) throw new Error(`repository ${repoPath} cannot be read`);
  let ref = "";
  if (reference) {
    const m = /^#?(\d+)$/.exec(String(reference).trim()) ?? /\/issues\/(\d+)/.exec(String(reference));
    if (m) {
      const issue = issues.find((i) => i.id === Number(m[1]));
      if (!issue) throw new Error(`issue ${reference} not found`);
      ref = `Issue #${issue.id}: ${issue.title}\n\n${issue.body}\n\n### Comments\n\n` + (issue.comments.map((c) => `- @${c.author}: ${c.body}`).join("\n") || "(none)");
    } else {
      const text = files[String(reference).replace(/^\.?\//, "")];
      if (text === undefined) throw new Error(`spec ${reference} not found`);
      ref = `${reference}\n\n${text}`;
    }
  }
  await call.files.write("/context.md", enc(`# Context\n\n## Work\n\n${request}\n` + (reference ? `\n## Reference\n\n${ref}\n` : "")));
  return { outputs: {}, summary: "Context gathered." };
}

export async function Explore(call: Call) {
  if (unreachable(call.inputs.repo)) throw new Error(`repository ${call.inputs.repo} cannot be read`);
  const glossary = files["CONTEXT.md"].split("\n").filter((l) => l.startsWith("- ")).join("\n");
  const adrs = Object.keys(files).filter((p) => p.startsWith("docs/adr/")).map((p) => `- ${files[p].split("\n")[0].replace(/^# /, "")}`).join("\n");
  const text = `# Exploration\n\n## Glossary\n\n${glossary}\n\n## ADRs\n\n${adrs}\n\n## Prefactoring\n\n- listOrders builds its date-range query inline in three places: extract one query first.\n`;
  await call.files.write("/exploration.md", enc(text));
  return { outputs: {}, summary: "Explored." };
}

const t = (n: number, kind: string, slug: string, title: string, blockedBy: number[], delivers: string): Ticket => ({
  n, kind, slug, title, blockedBy, delivers, criteria: [`${title} works end to end and is covered by a test`],
});
const BREAKDOWNS: Record<string, { slug: string; tickets: (wrong: boolean, feedback: string) => Ticket[] }> = {
  "CSV export": {
    slug: "csv-export",
    tickets: (wrong, feedback) => {
      const pre = t(1, "prefactor", "extract-order-range-query", "Extract the order range query", [], "One query lists the Orders of a date range; the three inline copies use it.");
      if (/merge tickets 2 and 3/i.test(feedback))
        return [pre, t(2, "slice", "export-orders-as-csv", "Export a date range of orders as CSV with progress", [1], "An Admin exports a date range from the Orders page as an Export Job, sees progress and downloads the CSV.")];
      if (/split ticket 2/i.test(feedback))
        return [
          pre,
          t(2, "slice", "start-csv-export-job", "Start a CSV Export Job for a date range", [1], "An Admin starts an Export Job for a date range and gets a job id."),
          t(3, "slice", "format-csv-columns", "Format the CSV columns from cents", wrong ? [9] : [2], "The finished job's CSV holds order number, date, account, total and status."),
          t(4, "slice", "show-export-progress", "Show export progress and a download link", [3], "The Orders page polls the job and offers the CSV download."),
        ];
      return [
        pre,
        t(2, "slice", "export-small-range-csv", "Export a small date range as CSV", [1], "An Admin exports a date range from the Orders page as an Export Job and gets a CSV."),
        t(3, "slice", "show-export-progress", "Show export progress and a download link", [2], "The Orders page polls the Export Job and offers the CSV download."),
      ];
    },
  },
  customer_id: {
    slug: "account-id-rename",
    tickets: () => [
      t(1, "expand", "add-account-id", "Add account_id beside customer_id", [], "account_id exists and is kept in sync with customer_id; nothing breaks."),
      t(2, "migrate", "migrate-billing", "Migrate billing to account_id", [1], "The billing package reads and writes account_id only."),
      t(3, "migrate", "migrate-shipping", "Migrate shipping to account_id", [1], "The shipping package reads and writes account_id only."),
      t(4, "migrate", "migrate-orders-app", "Migrate the orders app to account_id", [1], "The orders app reads and writes account_id only."),
      t(5, "contract", "drop-customer-id", "Drop customer_id", [2, 3, 4], "customer_id no longer exists; CI is green."),
    ],
  },
  "Bulk import": {
    slug: "bulk-import",
    tickets: (wrong) =>
      wrong
        ? [t(1, "slice", "report-invalid-rows", "Report invalid import rows", [2], "The Admin sees which rows were rejected and why."),
           t(2, "slice", "import-valid-rows", "Import the valid rows of a CSV", [], "An Admin uploads a CSV and its valid rows become Orders.")]
        : [t(1, "slice", "import-valid-rows", "Import the valid rows of a CSV", [], "An Admin uploads a CSV and its valid rows become Orders."),
           t(2, "slice", "report-invalid-rows", "Report invalid import rows", [1], "The Admin sees which rows were rejected and why.")],
  },
  "Audit log": {
    slug: "audit-log",
    tickets: () => [
      t(1, "slice", "record-order-changes", "Record order changes", [], "Every Order change is stored with who and when."),
      t(2, "slice", "show-audit-trail", "Show the audit trail", [2], "An Admin sees an Order's changes."),
    ],
  },
  webhook: {
    slug: "partner-webhooks",
    tickets: () => [
      t(1, "slice", "register-partner-endpoint", "Register a partner endpoint", [], "A partner registers a URL for order events."),
      t(2, "slice", "deliver-order-created", "Deliver order-created events", [1], "A created Order is posted to every registered endpoint."),
      t(3, "slice", "sign-webhook-payloads", "Sign webhook payloads", [2], "Every delivery carries an HMAC signature the partner can verify."),
    ],
  },
};

export async function Draft(call: Call) {
  const request = String(call.inputs.request ?? "");
  const key = Object.keys(BREAKDOWNS).find((k) => request.includes(k));
  if (!key) throw new Error("no breakdown for this request in the stand-in's table");
  const reason = reasonOf(call.prompt) ?? "";
  const checkSentBack = reason.startsWith("The breakdown breaks");
  const feedback = String(call.inputs.feedback ?? "");
  // "wrong" means the first draft for this input: before a check sent it back
  const tickets = BREAKDOWNS[key].tickets(!checkSentBack, feedback);
  return { outputs: { tickets, featureSlug: BREAKDOWNS[key].slug }, summary: `${tickets.length} tickets` };
}

export async function PostIssues(call: Call) {
  const { issueDrafts, parentIssue, readyLabel, trackerCmd } = call.inputs;
  if (unreachable(trackerCmd)) throw new Error("no tracker command");
  const refused: string[] = (tracker as { refuseTitles: string[] }).refuseTitles;
  let next = Math.max(...issues.map((i) => i.id)) + 1;
  const ids = new Map<number, number>();
  const lines: string[] = [];
  const posted: { n: number; id: string }[] = [];
  for (const d of issueDrafts as { n: number; title: string; blockedBy: number[] }[]) {
    const blocked = d.blockedBy.map((b) => ids.get(b)).filter(Boolean);
    const cmd = `create --title "${d.title}" --label ${readyLabel}${parentIssue ? ` --parent ${parentIssue}` : ""}${blocked.length ? ` --blocked-by ${blocked.join(",")}` : ""}`;
    if (refused.includes(d.title)) { lines.push(`- \`${cmd}\` → refused: ${(tracker as { refuseReason: string }).refuseReason}`); continue; }
    const id = next++;
    ids.set(d.n, id);
    posted.push({ n: d.n, id: String(id) });
    lines.push(`- \`${cmd}\` → created #${id}`);
  }
  await call.files.write("/posted.md", enc(`# Posted\n\n${lines.join("\n")}\n`));
  return { outputs: { posted }, summary: `${posted.length} issues created` };
}
