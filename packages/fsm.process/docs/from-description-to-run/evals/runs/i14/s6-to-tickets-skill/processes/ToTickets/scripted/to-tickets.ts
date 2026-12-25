// Scripted stand-ins for the agent states. They decide only from the inputs the real agent gets,
// and read the fakes through fake.json, the source setup.sh builds the fakes from.
import fake from "./fake.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
type Ticket = {
  number: number;
  title: string;
  kind: string;
  blockedBy: number[];
  delivers: string;
  criteria: string[];
};

const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try {
    for await (const c of chunks) s += d.decode(c, { stream: true });
  } catch {
    return "";
  }
  return s;
};
const repo = fake.repo as Record<string, string>;
const trackers = fake.trackers as Record<string, { info: { nativeBlocking: boolean; subIssues: boolean }; issues: any[] }>;
const servers = fake.server as Record<string, { refuseCreatesAfter?: number }>;
const caseOf = (path: unknown) => String(path ?? "").replace(/\/+$/, "").split("/").pop() ?? "";

export async function Gather(call: Call) {
  const request = String(call.inputs.request ?? "");
  const ref = String(call.inputs.reference ?? "").trim();
  let out = `## Request\n\n${request}\n`;
  let parentIssue = "";
  if (ref) {
    if (/^#?\d+$/.test(ref)) {
      const n = Number(ref.replace("#", ""));
      const issue = trackers[caseOf(call.inputs.tracker)]?.issues.find((i) => i.number === n);
      if (!issue) throw new Error(`issue ${ref} cannot be read`);
      const comments = issue.comments.map((c: any) => `- ${c.author}: ${c.body}`).join("\n") || "(no comments)";
      out += `\n## Reference: #${n} ${issue.title}\n\n${issue.body}\n\n### Comments\n\n${comments}\n`;
      parentIssue = String(n);
    } else {
      const body = repo[ref.replace(/^\.?\//, "")];
      if (body === undefined) throw new Error(`${ref} does not exist in the repository`);
      out += `\n## Reference: ${ref}\n\n${body}`;
    }
  }
  await call.files.write("/context.md", enc(out));
  return { outputs: { parentIssue }, summary: ref ? `Read ${ref}.` : "Request only." };
}

export async function Explore(call: Call) {
  const context = await text(call.files.read("/context.md"));
  const rename = /rename/i.test(context) && /Customer/.test(context);
  const md = [
    "## Current state",
    "",
    "Invoices belong to a Customer (the glossary's Account); money is integer cents, formatted in several places; the billing page lists the current period's invoices.",
    "",
    "## Glossary",
    "",
    "- Invoice: a bill sent to an Account for one billing period.",
    "- Account: the paying party (older code calls it Customer).",
    "- Money: integer cents with a currency.",
    "",
    "## ADRs",
    "",
    "- ADR 0003 Money is integer cents: format only at the edge, through one formatter.",
    "",
    "## Prefactoring",
    "",
    rename ? "None" : "- Money formatting is duplicated: one shared money formatter first.",
    "",
  ].join("\n");
  await call.files.write("/exploration.md", enc(md));
  return { outputs: {}, summary: "Explored." };
}

const t = (number: number, title: string, kind: string, blockedBy: number[], delivers: string, criteria: string[]): Ticket =>
  ({ number, title, kind, blockedBy, delivers, criteria });

const EXPORT: Ticket[] = [
  t(1, "One shared Money formatter", "prefactor", [], "Every place that shows Money formats it through one formatter, per ADR 0003.", ["All Money shown in the UI goes through the shared formatter", "Existing invoice views look unchanged"]),
  t(2, "Download the period's invoices as CSV", "slice", [1], "An accountant clicks Export on the billing page and gets the current period's Invoices as CSV.", ["The CSV has invoice number, account name, issue date, total and status", "Totals are formatted Money"]),
  t(3, "Filter the export by status", "slice", [2], "An accountant exports only paid, open or overdue Invoices.", ["Choosing overdue exports only overdue Invoices"]),
];
const EXPORT_MERGED: Ticket[] = [
  EXPORT[0],
  t(2, "Download the period's invoices as CSV, filtered by status", "slice", [1], "An accountant exports the current period's Invoices as CSV, all or only one status.", ["The CSV has invoice number, account name, issue date, total and status", "Choosing overdue exports only overdue Invoices"]),
];
const RENAME: Ticket[] = [
  t(1, "Expand: add Account beside Customer", "expand", [], "Account exists as the new name of Customer; both compile and old call sites keep working.", ["Account and Customer are interchangeable", "CI is green"]),
  t(2, "Migrate billing to Account", "migrate", [1], "Every billing call site uses Account.", ["No Customer reference is left in billing", "CI is green"]),
  t(3, "Migrate web to Account", "migrate", [1], "Every web call site uses Account.", ["No Customer reference is left in web", "CI is green"]),
  t(4, "Contract: delete Customer", "contract", [2, 3], "Customer no longer exists; Account is the only name.", ["Customer is gone", "CI is green"]),
];
const NOTIFY_BAD: Ticket[] = [
  t(1, "Email the Account when an invoice is paid", "slice", [2], "When an Invoice is paid, the Account gets an email.", ["Paying an invoice sends one email"]),
  t(2, "Mail sending through one mailer", "prefactor", [], "Emails go through one mailer.", ["The existing reminder email uses the mailer"]),
];
const NOTIFY_GOOD: Ticket[] = [
  t(1, "Mail sending through one mailer", "prefactor", [], "Emails go through one mailer.", ["The existing reminder email uses the mailer"]),
  t(2, "Email the Account when an invoice is paid", "slice", [1], "When an Invoice is paid, the Account gets an email.", ["Paying an invoice sends one email"]),
];
const AUDIT_BAD: Ticket[] = [
  t(1, "Record invoice changes", "slice", [2], "Every change to an Invoice is recorded.", ["Editing an invoice adds one record"]),
  t(2, "Show the audit log", "slice", [1], "An accountant sees the changes of an Invoice.", ["The invoice page lists its changes"]),
];

const breakdownOf = (tickets: Ticket[]) =>
  tickets
    .map((x) => {
      const by = x.blockedBy.length
        ? x.blockedBy.map((b) => `${b}. ${tickets.find((y) => y.number === b)?.title ?? "?"}`).join(", ")
        : "None (can start immediately)";
      return `## ${x.number}. ${x.title}\n\n- **Blocked by:** ${by}\n- **What it delivers:** ${x.delivers}\n`;
    })
    .join("\n");

export async function Draft(call: Call) {
  const context = await text(call.files.read("/context.md"));
  const feedback = String(call.inputs.feedback ?? "");
  const checked = /## How the previous visit ended\n\nCheck: /.test(call.prompt);
  let tickets: Ticket[];
  let slug: string;
  if (/audit log/i.test(context)) [tickets, slug] = [AUDIT_BAD, "invoice-audit-log"];
  else if (/notification/i.test(context)) [tickets, slug] = [checked ? NOTIFY_GOOD : NOTIFY_BAD, "paid-invoice-email"];
  else if (/rename/i.test(context) && /Customer/.test(context)) [tickets, slug] = [RENAME, "rename-customer-to-account"];
  else [tickets, slug] = [/merge tickets 2 and 3/i.test(feedback) ? EXPORT_MERGED : EXPORT, "export-invoices"];
  await call.files.write("/breakdown.md", enc(breakdownOf(tickets)));
  return { outputs: { tickets, featureSlug: slug }, summary: `${tickets.length} tickets.` };
}

export async function PublishIssues(call: Call) {
  const name = caseOf(call.inputs.tracker);
  const tracker = trackers[name];
  if (!tracker) throw new Error(`no tracker at ${call.inputs.tracker}`);
  const tickets: Ticket[] = call.inputs.ticketList ?? [];
  const parent = String(call.inputs.parentIssue ?? "").trim();
  const label = String(call.inputs.readyLabel ?? "ready-for-agent");
  const limit = servers[name]?.refuseCreatesAfter ?? Infinity;
  let next = Math.max(0, ...tracker.issues.map((i) => i.number)) + 1;
  const lines: string[] = [];
  const published: { ticket: number; issue: number }[] = [];
  const issueOf = new Map<number, number>();
  for (const x of tickets) {
    const call1 = `tracker create --title "${x.title}" --label ${label}${parent ? ` --parent ${parent}` : ""}`;
    if (published.length >= limit) {
      lines.push(`${call1} → error: tracker refused the request`);
      break;
    }
    const n = next++;
    issueOf.set(x.number, n);
    published.push({ ticket: x.number, issue: n });
    lines.push(`${call1} → #${n}`);
    if (tracker.info.nativeBlocking)
      for (const b of x.blockedBy) lines.push(`tracker block ${n} --by ${issueOf.get(b)} → ok`);
  }
  await call.files.write("/publish.md", enc(lines.join("\n") + "\n"));
  return {
    outputs: { published, edges: tracker.info.nativeBlocking ? "native" : "text" },
    summary: `${published.length} of ${tickets.length} published.`,
  };
}
