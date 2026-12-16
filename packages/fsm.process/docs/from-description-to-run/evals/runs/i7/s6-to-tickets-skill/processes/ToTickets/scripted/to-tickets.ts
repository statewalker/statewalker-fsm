// Scripted stand-ins of ToTickets' agent states. They decide only from what the real agent reads:
// the prompt's variables and the instance's files; the outside resources come from fake.json, the
// same JSON fixtures/setup.sh builds the fakes from.
import fake from "./fake.json";

type Call = { prompt: string; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Ticket = { n: number; title: string; slug: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => { let s = ""; const d = new TextDecoder(); for await (const c of chunks) s += d.decode(c, { stream: true }); return s; };
const readFile = async (call: Call, p: string) => { try { return await text(call.files.read(p)); } catch { return undefined; } };
const input = (prompt: string, name: string) => {
  const line = new RegExp("^- variable `" + name + "` = (.*)$", "m").exec(prompt)?.[1] ?? "";
  for (let end = line.length; end > 0; end = line.lastIndexOf(" — ", end - 1))
    try { return JSON.parse(line.slice(0, end)); } catch {}
  return undefined;
};
// The engine headed the reason "## Your previous attempt was rejected" (code.md), now "## How the previous visit ended".
const reasonOf = (prompt: string) => /## (?:Your previous attempt was rejected|How the previous visit ended)\n\n(.*)/.exec(prompt)?.[1];
const repo = fake.repo as Record<string, string>;
const t = (n: number, title: string, slug: string, kind: string, blockedBy: number[], delivers: string, criteria: string[]): Ticket => ({ n, title, slug, kind, blockedBy, delivers, criteria });

export async function Gather(call: Call) {
  const context: string | undefined = input(call.prompt, "context");
  const reference: string | undefined = input(call.prompt, "reference");
  let goal = context ?? "";
  let reqs: string[] = [];
  let feature: string | undefined;
  let parentIssue: number | undefined;
  if (reference) {
    if (/^#?\d+$/.test(reference)) {
      const issue = fake.issues.find((i) => i.number === Number(reference.replace("#", "")));
      if (!issue || !input(call.prompt, "trackerPath")) throw new Error(`issue ${reference} cannot be read`);
      parentIssue = issue.number;
      goal = `${issue.title}. ${issue.body}`;
      reqs = [...issue.comments];
      feature = "rename-customer-to-account";
    } else {
      const spec = repo[reference];
      if (!spec || !input(call.prompt, "repo")) throw new Error(`${reference} cannot be read`);
      goal = spec.split("\n").find((l) => l && !l.startsWith("#")) ?? spec;
      reqs = spec.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2));
      feature = "ledger-export";
    }
  }
  if (!goal) throw new Error("nothing to break down");
  if (context && reference) reqs.push(context);
  feature ??= goal.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 3).join("-");
  await call.files.write("/gathered.md", enc(`## Goal\n\n${goal}\n\n## Requirements\n\n${reqs.map((r) => `- ${r}`).join("\n") || "- (none beyond the goal)"}\n`));
  return { outputs: { feature, ...(parentIssue ? { parentIssue } : {}) }, summary: `Gathered ${feature}` };
}

export async function Explore(call: Call) {
  const path: string = input(call.prompt, "repo") ?? "";
  if (!path || path.endsWith("/missing")) throw new Error(`${path} cannot be read`);
  const glossary = repo["docs/glossary.md"].split("\n").filter((l) => l.startsWith("- ")).join("\n");
  const adrs = Object.keys(repo).filter((p) => p.startsWith("docs/adr/")).map((p) => `- ${repo[p].split("\n")[0].replace("# ", "")}`).join("\n");
  await call.files.write("/exploration.md", enc(`## Glossary\n${glossary}\n\n## ADRs\n${adrs}\n\n## Prefactoring\n- Extract the month invoice query from the invoices page controller into a shared query.\n`));
  return { outputs: {}, summary: "Explored" };
}

export async function Draft(call: Call) {
  const gathered = (await readFile(call, "/gathered.md")) ?? "";
  const round = Number(input(call.prompt, "round") ?? 1);
  const reason = reasonOf(call.prompt);
  let tickets: Ticket[];
  if (/each must ship before the other/i.test(gathered)) {
    // A contradictory plan: the judgment keeps putting the dependent ticket first.
    tickets = [
      t(1, "Self-serve plan change", "self-serve-plan-change", "slice", [2], "An account owner changes plan from settings.", ["The new plan shows on the next invoice."]),
      t(2, "Prorated billing", "prorated-billing", "slice", [1], "A plan change mid-period bills the prorated amount.", ["The invoice shows both partial periods."]),
    ];
  } else if (/rename customer_id/i.test(gathered)) {
    const fixed = reason !== undefined;
    tickets = [
      t(1, "Expand: add account_id beside customer_id", "expand-account-id", "expand", [], "The schema and models carry account_id, kept in sync with customer_id; nothing breaks.", ["Writes fill both columns.", "CI is green."]),
      t(2, "Migrate api/ (and jobs/) to account_id", "migrate-api", "migrate", [1], "Every API and job call site reads and writes account_id.", ["No customer_id use left in api/ or jobs/.", "CI is green."]),
      t(3, "Migrate web/ to account_id", "migrate-web", "migrate", [1], "Every web call site uses account_id.", ["No customer_id use left in web/.", "CI is green."]),
      t(4, "Contract: drop customer_id", "contract-customer-id", "contract", fixed ? [2, 3] : [2], "The old column and its sync are gone.", ["customer_id no longer exists.", "CI is green."]),
    ];
  } else {
    const split = /split/i.test(reason ?? "");
    tickets = [
      t(1, "Share the month invoice query", "share-month-invoice-query", "prefactor", [], "The invoices page reads its month through a shared query, unchanged for users.", ["The invoices page shows the same invoices as before."]),
      t(2, "Ledger export job writes a CSV", "ledger-export-job", "slice", [1], "An accountant starts a ledger export for a month and gets a CSV of every invoice: number, account, amount in cents, status.", ["The CSV lists every invoice of the month.", "Amounts are integer cents."]),
      t(3, "Start and download the export from the invoices page", "export-from-invoices-page", "slice", [2], "From the invoices page, a user starts the export and downloads the file when the job is done.", ["The download link appears when the job is done."]),
    ];
    if (split) {
      tickets[2] = t(3, "Start the export from the invoices page", "start-export", "slice", [2], "From the invoices page, a user starts the export and sees it running.", ["Starting shows the job as running."]);
      tickets.push(t(4, "Download the finished export", "download-export", "slice", [3], "When the export job is done, the user downloads the CSV from the invoices page.", ["The download link appears when the job is done."]));
    }
  }
  const feature = input(call.prompt, "feature");
  await call.files.write("/breakdown.json", enc(JSON.stringify({ feature, tickets }, null, 2) + "\n"));
  return { outputs: { draftedRound: round }, summary: `${tickets.length} tickets, round ${round}` };
}

export async function PublishTracker(call: Call) {
  const path: string = input(call.prompt, "trackerPath") ?? "";
  if (!path || path.endsWith("/missing")) throw new Error(`no tracker at ${path}`);
  const tickets: Ticket[] = JSON.parse((await readFile(call, "/breakdown.json")) ?? "{}").tickets ?? [];
  const next = Math.max(...fake.issues.map((i) => i.number)) + 1;
  const issues: Record<string, number> = {};
  tickets.forEach((tk, i) => (issues[String(tk.n)] = next + i));
  await call.files.write("/published.md", enc(tickets.map((tk) => `${tk.n}. #${issues[String(tk.n)]} ${tk.title}`).join("\n") + "\n"));
  return { outputs: { issues }, summary: `${tickets.length} issues created` };
}
