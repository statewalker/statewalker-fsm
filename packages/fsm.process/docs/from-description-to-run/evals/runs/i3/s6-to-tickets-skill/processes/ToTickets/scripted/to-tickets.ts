// Scripted stand-ins of the agent states, played offline. Each decides only from what the real agent reads.
type Call = {
  prompt: string;
  files: {
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
    read?(p: string): AsyncIterable<Uint8Array>;
  };
};
type Ticket = { n: number; title: string; slug: string; blockedBy: number[]; delivers: string; criteria: string[] };

const enc = (s: string) => [new TextEncoder().encode(s)];
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
async function readText(call: Call, path: string): Promise<string> {
  try {
    if (!call.files.read) return "";
    const dec = new TextDecoder();
    let s = "";
    for await (const chunk of call.files.read(path)) s += dec.decode(chunk, { stream: true });
    return s;
  } catch {
    return "";
  }
}
const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 4).join("-") || "feature";

export async function Gather(call: Call) {
  const plan: string | undefined = input(call.prompt, "plan");
  const reference: string | undefined = input(call.prompt, "reference");
  // A reference the agent cannot fetch: the real agent's `gh issue view` / Read fails the same way.
  if (reference && /deleted|not[- ]found|does-not-exist/i.test(reference)) {
    throw new Error(`Cannot read the reference ${reference}`);
  }
  const issue = reference && /(#\d+|\/issues\/\d+)/.exec(reference)?.[1];
  const fetched = reference ? `## Reference ${reference}\n\n(body and comments of ${reference})\n` : "";
  const body = `# Context\n\n${plan ?? ""}\n\n${fetched}`;
  await call.files.write("/context.md", enc(body));
  const feature = slugify(plan ?? reference ?? "feature");
  return { outputs: issue ? { feature, parentIssue: issue } : { feature }, summary: `context for ${feature}` };
}

export async function Explore(call: Call) {
  const repo: string = input(call.prompt, "repo");
  // A path that does not exist: the real agent's `ls` fails the same way.
  if (/missing|does-not-exist/i.test(repo)) throw new Error(`Cannot read the codebase at ${repo}`);
  const notes = `# Notes on ${repo}\n\n## Glossary\n- Ticket, Blocker, Tracker\n\n## ADRs\n- none in this area\n\n## Prefactors\n- Extract the shared validation helper first\n`;
  await call.files.write("/notes.md", enc(notes));
  return { outputs: {}, summary: "codebase explored" };
}

const t = (n: number, title: string, blockedBy: number[], delivers: string): Ticket => ({
  n, title, slug: slugify(title), blockedBy, delivers, criteria: [`${title} works end to end`, "Tests cover it"],
});

export async function Draft(call: Call) {
  const round: number = input(call.prompt, "round") ?? 1;
  const feedback: string = input(call.prompt, "feedback") ?? "";
  const rejected = /Your previous attempt was rejected/.test(call.prompt);
  const context = (await readText(call, "/context.md")) || (input(call.prompt, "plan") ?? "");
  const hasNotes = /notes\.md/.test(call.prompt) && (await readText(call, "/notes.md")) !== "";
  let tickets: Ticket[];
  if (/rename|retype/i.test(context)) {
    // A wide refactor: expand, migrate batches, contract.
    tickets = [
      t(1, "Expand: add the new column beside the old", [], "Both forms exist; nothing breaks."),
      t(2, "Migrate the api package", [1], "The api package uses the new form; CI green."),
      t(3, "Migrate the web package", [1], "The web package uses the new form; CI green."),
      t(4, "Contract: delete the old column", [2, 3], "Only the new form remains."),
    ];
  } else {
    const titles: [string, string][] = [];
    if (hasNotes) titles.push(["Prefactor: extract the shared validation helper", "The helper exists; behaviour unchanged."]);
    titles.push(["Create a ticket end to end", "A user creates a ticket and sees it listed."]);
    if (/coarser|merge/i.test(feedback)) {
      titles.push(["Block tickets and show the frontier", "Blockers and the frontier work."]);
    } else {
      titles.push(["Block a ticket by another", "A user marks a blocker and sees it on both tickets."]);
      if (/finer|split/i.test(feedback)) titles.push(["Unblock a ticket", "A user removes a blocker."]);
      titles.push(["Show the frontier", "A user sees the tickets whose blockers are all done."]);
    }
    tickets = titles.map(([title, delivers], i) => t(i + 1, title, i ? [i] : [], delivers));
    // Mutually dependent work: the agent first writes the cycle it read in the plan; a rejection
    // naming the broken edge makes it break the cycle, unless the plan says it cannot be split.
    const cyclic = /mutually dependent/i.test(context);
    const unsplittable = /cannot be split/i.test(context);
    if (cyclic && (unsplittable || !rejected)) tickets[0] = { ...tickets[0], blockedBy: [tickets.length] };
  }
  const list = tickets
    .map((x) => `${x.n}. **${x.title}**\n   - Blocked by: ${x.blockedBy.length ? x.blockedBy.join(", ") : "None"}\n   - Delivers: ${x.delivers}`)
    .join("\n");
  await call.files.write("/breakdown.md", enc(`# Proposed breakdown (round ${round})\n\n${list}\n`));
  return {
    outputs: { tickets, featureSlug: slugify(context.replace(/^# Context\s*/, "")), draftedRound: round },
    summary: `${tickets.length} tickets, round ${round}`,
  };
}

export async function FileIssues(call: Call) {
  const tickets: Ticket[] = input(call.prompt, "tickets") ?? [];
  const project: string | undefined = input(call.prompt, "trackerProject");
  const parent: string | undefined = input(call.prompt, "parentIssue");
  if (!project) throw new Error("No tracker project to file the issues in.");
  const ids: Record<string, string> = {};
  tickets.forEach((x, i) => (ids[String(x.n)] = `#${101 + i}`));
  const lines = tickets.map(
    (x) => `${x.n} ${ids[String(x.n)]} ${x.title} blocked by ${x.blockedBy.map((b) => ids[String(b)]).join(", ") || "none"}${parent ? ` (sub-issue of ${parent})` : ""}`,
  );
  await call.files.write("/published.md", enc(`# Published to ${project}\n\n${lines.join("\n")}\n`));
  return { outputs: { issueIds: ids }, summary: `${tickets.length} issues filed in ${project}` };
}
