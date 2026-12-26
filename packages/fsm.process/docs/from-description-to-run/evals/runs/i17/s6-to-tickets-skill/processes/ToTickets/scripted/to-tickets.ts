// ToTickets' stand-ins, exported under the state's name. They decide only from what the real agent also gets,
// reading the fakes through world.json (the fakes' source: fixtures/setup.sh writes them from it).
import world from "./world.json";
import drafts from "./drafts.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Tracker = { native: boolean; next: number; rejectTitle?: string; issues: Record<string, { title: string; body: string; comments: { author: string; body: string }[] }> };
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const trackers = world.trackers as Record<string, Tracker>;
const files = world.codebase as Record<string, string>;

export async function Gather(call: Call) {
  const { request, reference, trackerRepo } = call.inputs;
  const ref = String(reference ?? "").trim();
  let body = "none", comments: string | undefined, sourceIssue = "";
  if (/^#?\d+$/.test(ref) || /\/issues\/\d+\/?$/.test(ref)) {
    const n = /(\d+)\/?$/.exec(ref)![1];
    const issue = trackers[trackerRepo]?.issues[n];
    if (!issue) throw new Error(`gh: no issue ${n} in ${trackerRepo}`); // the real agent could not fetch it either
    body = `${issue.title}\n\n${issue.body}`;
    comments = issue.comments.map((c) => `${c.author}: ${c.body}`).join("\n\n");
    sourceIssue = n;
  } else if (ref) {
    const name = ref.split("/").pop()!;
    const text = Object.entries(files).find(([p]) => p.endsWith(`/${name}`))?.[1];
    if (/\/missing$/.test(ref) || text === undefined) throw new Error(`cannot read ${ref}`);
    body = text.trim();
  }
  await call.files.write("/context.md", enc(`## Request\n\n${request}\n\n## Reference\n\n${body}\n${comments ? `\n## Comments\n\n${comments}\n` : ""}`));
  return { outputs: { sourceIssue }, summary: sourceIssue ? `Read issue #${sourceIssue} and its comments.` : "Gathered the context." };
}

export async function Explore(call: Call) {
  const e = world.exploration;
  const text = `## Glossary\n\n${e.glossary.map((t) => `- ${t}`).join("\n")}\n\n## ADRs\n\n${e.adrs.map((t) => `- ${t}`).join("\n")}\n\n## Prefactoring\n\n${e.prefactoring.map((t) => `- ${t}`).join("\n")}\n`;
  await call.files.write("/exploration.md", enc(text));
  return { outputs: {}, summary: "Explored the codebase." };
}

// Judgments keyed by what the request is about (exact phrase, unique per path).
export async function Draft(call: Call) {
  const request = String(call.inputs.request ?? "");
  const key = Object.keys(drafts).find((k) => request.toLowerCase().includes(k));
  if (!key) throw new Error("no draft for this request");
  const entry = (drafts as Record<string, any>)[key];
  const reason = reasonOf(call.prompt);
  const feedback = String(call.inputs.feedback ?? "").trim();
  let tickets = entry.first;
  if (feedback && entry.revised) {
    tickets = structuredClone(entry.revised);
    const previous = JSON.stringify(call.inputs.ticketList ?? []);
    // the same change asked again: text that follows it again, never a counter
    if (previous.includes(tickets[tickets.length - 1].title)) tickets[tickets.length - 1].delivers += ` As asked again: ${feedback}`;
  } else if (reason?.startsWith("Check:") && entry.fixed) tickets = entry.fixed;
  return { outputs: { tickets: JSON.stringify(tickets), featureSlug: entry.featureSlug }, summary: `${tickets.length} tickets.` };
}

// The tracker's effect, described: the scripted paths check the record and published.md; the real path the fake's log.
export async function PublishIssues(call: Call) {
  const { ticketList, trackerRepo, parentIssue } = call.inputs;
  const t = trackers[trackerRepo];
  if (!t) throw new Error(`GraphQL: Could not resolve to a Repository with the name '${trackerRepo}'.`);
  let next = t.next;
  const issues: { ticket: number; number: number }[] = [];
  const lines: string[] = [];
  for (const k of ticketList as { n: number; title: string }[]) {
    if (t.rejectTitle && k.title.includes(t.rejectTitle)) { lines.push(`${k.n}. ${k.title} → not created (the tracker refused the title)`); continue; }
    issues.push({ ticket: k.n, number: next });
    lines.push(`${k.n}. ${k.title} → #${next++}`);
  }
  const edges = t.native ? "native" : "text";
  const parent = String(parentIssue ?? "");
  await call.files.write("/published.md", enc(`${lines.join("\n")}\n\nEdges: ${edges}\n${parent ? `Parent: #${parent}\n` : ""}`));
  return { outputs: { issues: JSON.stringify(issues), edges, parent }, summary: `${issues.length} issues.` };
}
