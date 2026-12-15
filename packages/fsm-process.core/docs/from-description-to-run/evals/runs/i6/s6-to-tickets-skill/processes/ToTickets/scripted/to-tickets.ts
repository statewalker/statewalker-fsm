// Scripted stand-ins of ToTickets's agent states. They read what the real agent reads (the
// reference, context.md, the previous breakdown, the rejection reason) and take their judgments
// from plans.json; the fakes they stand on are fake.json (fixtures/setup.sh writes the same files).
import fake from "./fake.json";
import table from "./plans.json";

type Ticket = { n: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };
type Plan = { tickets: Ticket[]; firstDraft?: Ticket[] };
type Call = {
  prompt: string;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};

const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try {
    for await (const c of chunks) s += d.decode(c, { stream: true });
  } catch {
    return undefined;
  }
  return s;
};
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  if (!m) return undefined;
  try {
    return JSON.parse(m[1]);
  } catch {
    return undefined;
  }
};
const reasonOf = (prompt: string) => /## Your previous attempt was rejected\n\n(.*)/.exec(prompt)?.[1];
const slugs = table.slugs as Record<string, string>;
const plans = table.plans as Record<string, Plan>;
const titleOf = (md: string) => /^# (.+)$/m.exec(md)?.[1]?.trim() ?? "";

export async function Gather(call: Call) {
  const context = input(call.prompt, "context") as string | undefined;
  const reference = input(call.prompt, "reference") as string | undefined;
  let title = "";
  let body = "";
  let parentIssue: number | undefined;
  if (reference) {
    const issue = /^#(\d+)$/.exec(reference.trim());
    const raw = issue
      ? (fake.tracker as Record<string, string>)[`issues/${issue[1]}.json`]
      : (fake.repo as Record<string, string>)[reference.trim()];
    if (!raw) throw new Error(`The reference ${reference} cannot be read.`);
    if (issue) {
      const i = JSON.parse(raw) as { id: number; title: string; body: string; comments: { author: string; body: string }[] };
      parentIssue = i.id;
      title = i.title;
      body = `${i.body}\n\n## Comments\n\n${i.comments.map((c) => `- ${c.author}: ${c.body}`).join("\n")}`;
    } else {
      title = titleOf(raw);
      body = raw.replace(/^# .+\n/, "");
    }
  } else if (context) {
    title = titleOf(context) || "Plan from the conversation";
    body = context;
  } else {
    throw new Error("Nothing to break down: no conversation context and no reference.");
  }
  const md = `# ${title}\n\n${body.trim()}\n${context && reference ? `\n## From the conversation\n\n${context}\n` : ""}`;
  await call.files.write("/context.md", enc(md));
  const featureSlug = slugs[title] ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return { outputs: parentIssue ? { featureSlug, parentIssue } : { featureSlug }, summary: `Gathered ${title}.` };
}

export async function Explore(call: Call) {
  const repo = fake.repo as Record<string, string>;
  const adrs = Object.keys(repo).filter((p) => p.startsWith("docs/adr/"));
  const context = (await text(call.files.read("/context.md"))) ?? "";
  const prefactor = /split querying from formatting/i.test(context)
    ? "- Separate entry querying from statement formatting before adding CSV."
    : "- None found.";
  const md = `## Glossary\n\n${repo["CONTEXT.md"].replace(/^# .*\n\n/, "")}\n## ADRs\n\n${adrs
    .map((p) => `- ${titleOf(repo[p])}`)
    .join("\n")}\n\n## Prefactoring\n\n${prefactor}\n`;
  await call.files.write("/exploration.md", enc(md));
  return { outputs: {}, summary: "Explored the codebase." };
}

function mergeLastTwo(tickets: Ticket[]): Ticket[] {
  if (tickets.length < 2) return tickets;
  const a = tickets[tickets.length - 2];
  const b = tickets[tickets.length - 1];
  const merged: Ticket = {
    n: a.n,
    title: `${a.title}, ${b.title.charAt(0).toLowerCase()}${b.title.slice(1)}`,
    kind: a.kind,
    blockedBy: a.blockedBy,
    delivers: `${a.delivers} ${b.delivers}`,
    criteria: [...a.criteria, ...b.criteria],
  };
  return [...tickets.slice(0, -2), merged];
}

function breakdown(tickets: Ticket[]) {
  return tickets
    .map(
      (t) =>
        `${t.n}. **${t.title}**\n   - Blocked by: ${t.blockedBy.length ? t.blockedBy.join(", ") : "None"}\n   - What it delivers: ${t.delivers}`,
    )
    .join("\n");
}

export async function Draft(call: Call) {
  const round = input(call.prompt, "round") as number;
  const previous = input(call.prompt, "tickets") as Ticket[] | undefined;
  const reason = reasonOf(call.prompt);
  const context = (await text(call.files.read("/context.md"))) ?? "";
  const title = titleOf(context);
  const plan = plans[title] ?? Object.entries(plans).find(([k]) => slugs[k] === slugs[title])?.[1];
  if (!plan) throw new Error(`No plan can be drawn from ${title}.`);
  let tickets: Ticket[];
  if (reason && /merge/i.test(reason) && previous?.length) tickets = mergeLastTwo(previous);
  else if (reason) tickets = plan.tickets;
  else tickets = plan.firstDraft ?? plan.tickets;
  await call.files.write("/breakdown.md", enc(`# Proposed breakdown\n\n${breakdown(tickets)}\n`));
  return { outputs: { tickets, draftedRound: round }, summary: `${tickets.length} tickets.` };
}

export async function PublishTracker(call: Call) {
  const tickets = (input(call.prompt, "tickets") as Ticket[] | undefined) ?? [];
  const ids = Object.keys(fake.tracker)
    .map((p) => /^issues\/(\d+)\.json$/.exec(p)?.[1])
    .filter(Boolean)
    .map(Number);
  const next = Math.max(0, ...ids) + 1;
  const issueIds: Record<string, number> = {};
  tickets.forEach((t, i) => {
    issueIds[String(t.n)] = next + i;
  });
  return { outputs: { issueIds }, summary: `Published ${tickets.length} issues.` };
}
