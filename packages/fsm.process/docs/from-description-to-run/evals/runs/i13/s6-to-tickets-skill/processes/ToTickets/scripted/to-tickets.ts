// Stand-ins: they read the copy of the fakes in world.json (setup.sh builds the fakes from it).
import world from "./world.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Ticket = { number: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try { for await (const c of chunks) s += d.decode(c, { stream: true }); } catch { return undefined; }
  return s;
};
const put = (call: Call, p: string, s: string) => call.files.write(p, [new TextEncoder().encode(s)]);
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const last = (p: string) => String(p ?? "").split("/").pop() ?? "";
const t = (number: number, title: string, kind: string, blockedBy: number[], delivers: string, criteria: string[]): Ticket =>
  ({ number, title, kind, blockedBy, delivers, criteria });

export async function Gather(call: Call) {
  const ref = String(call.inputs.reference ?? "").trim();
  const request = String(call.inputs.request ?? "").trim();
  let source = "conversation", work = request, parentIssue = "";
  if (/^#?\d+$/.test(ref)) {
    const n = Number(ref.replace("#", ""));
    const issue = world.tracker.issues.find((i) => i.number === n);
    if (!issue) throw new Error(`the tracker has no issue #${n}`);
    source = `issue #${n}`;
    parentIssue = String(n);
    work = [request, `${issue.title}\n\n${issue.body}`, ...issue.comments.map((c) => `Comment by ${c.author}: ${c.body}`)].filter(Boolean).join("\n\n");
  } else if (ref) {
    const spec = (world.specs as Record<string, string>)[last(ref)];
    if (!spec) throw new Error(`cannot read ${ref}`);
    source = ref;
    work = [request, spec].filter(Boolean).join("\n\n");
  }
  await put(call, "/context.md", `## Source\n\n${source}\n\n## Work\n\n${work}\n`);
  return { outputs: { parentIssue }, summary: `Context from ${source}.` };
}

export async function Explore(call: Call) {
  const found = (world.explorations as Record<string, string>)[last(call.inputs.repo)];
  if (!found) throw new Error(`cannot read the codebase at ${call.inputs.repo}`);
  await put(call, "/exploration.md", found);
  return { outputs: {}, summary: "Explored the codebase." };
}

function rename(): Ticket[] {
  return [
    t(1, "Add customer_id beside cust_id", "expand", [], "Orders carry customer_id, kept in step with cust_id, so new code can read it.", ["Both columns hold the same value for every order", "CI stays green"]),
    t(2, "Move billing to customer_id", "migrate", [1], "Billing reads and writes customer_id only.", ["No billing code reads cust_id", "Invoices name the same customers as before"]),
    t(3, "Move reports to customer_id", "migrate", [1], "Reports read customer_id only.", ["No report reads cust_id", "Report totals are unchanged"]),
    t(4, "Drop cust_id", "contract", [2, 3], "The old column and field are gone.", ["cust_id no longer exists", "CI stays green"]),
  ];
}

function csv(explored: boolean, feedback: string, checkReason: string | undefined): Ticket[] {
  const pre = explored ? [t(1, "Extract the report query module", "prefactor", [], "Every report reads through one query module, so exports can reuse it.", ["The reports page shows the same data as before", "The query is built in one place"])] : [];
  const o = pre.length;
  let list = [
    ...pre,
    t(o + 1, "Download a report as CSV", "slice", o ? [1] : [], "A user downloads the report they are looking at as a CSV file.", ["The CSV holds the rows shown on the page", "The download works from the report page"]),
    t(o + 2, "Export honours the date range", "slice", [o + 1], "The CSV holds only the rows in the date range the user picked.", ["Rows outside the range are left out"]),
    t(o + 3, "Weekly CSV email subscription", "slice", [o + 1], "A user subscribes to a weekly email carrying one report's CSV.", ["The email goes through the outbox", "Unsubscribing stops it"]),
  ];
  if (/split ticket 2/i.test(feedback)) {
    list = [
      ...pre,
      t(o + 1, "Generate a report's CSV", "slice", o ? [1] : [], "The CSV for one report can be produced and verified through the API.", ["The CSV holds the report's rows"]),
      t(o + 2, "Download button for the CSV", "slice", [o + 1], "A user downloads the CSV from the report page.", ["The button is on the report page"]),
      t(o + 3, "Export honours the date range", "slice", [o + 2], "The CSV holds only the rows in the date range the user picked.", ["Rows outside the range are left out"]),
      t(o + 4, "Weekly CSV email subscription", "slice", [o + 1], "A user subscribes to a weekly email carrying one report's CSV.", ["The email goes through the outbox"]),
    ];
  }
  if (/merge tickets 3 and 4/i.test(feedback)) {
    // the merge leaves a stale edge until a check names it
    const stale = checkReason?.startsWith("Check:") ? [] : [o + 4];
    list = [
      ...list.slice(0, o + 2),
      t(o + 3, "Date-range export and weekly email", "slice", [o + 1, ...stale], "A user's CSV honours the date range and can be subscribed to weekly.", ["Rows outside the range are left out", "The email goes through the outbox"]),
    ];
  }
  return list;
}

export async function Draft(call: Call) {
  const context = (await text(call.files.read("/context.md"))) ?? "";
  const explored = /## Prefactoring/.test((await text(call.files.read("/exploration.md"))) ?? "");
  const reason = reasonOf(call.prompt);
  const feedback = String(call.inputs.feedback ?? "");
  if (/needs the other first/i.test(context)) {
    // the plan's own circular dependency: the stand-in keeps it
    const tickets = [t(1, "Accounts", "slice", [2], "Users have accounts.", ["Sign-up works"]), t(2, "Teams", "slice", [1], "Accounts belong to teams.", ["A team lists its accounts"])];
    return { outputs: { tickets, featureSlug: "accounts-and-teams" }, summary: "Two tickets." };
  }
  if (/customer_id/.test(context)) {
    const tickets = rename();
    const extra = /Add a final ticket titled '([^']+)'/i.exec(feedback)?.[1];
    if (extra) tickets.push(t(5, extra, "slice", [1, 2, 3, 4], "Readers of the changelog learn about the rename.", ["The changelog names the new column"]));
    return { outputs: { tickets, featureSlug: "customer-id-rename" }, summary: `${tickets.length} tickets.` };
  }
  const tickets = csv(explored, feedback, reason);
  return { outputs: { tickets, featureSlug: "csv-export" }, summary: `${tickets.length} tickets.` };
}

export async function PublishIssues(call: Call) {
  const bodies: { number: number }[] = call.inputs.issueBodies ?? [];
  const posted = bodies.map((b, i) => ({ number: b.number, issue: world.tracker.nextId + i }));
  return { outputs: { posted }, summary: `Created ${posted.length} issues.` };
}
