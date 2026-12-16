// Scripted stand-ins: each plays its agent from the inputs the real agent also gets.
import fake from "./fake.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type T = { number: number; title: string; slug: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (call: Call) => /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
const t = (number: number, title: string, blockedBy: number[], kind = "slice", criteria = [`${title} works end to end`]): T => ({
  number, title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), kind, blockedBy,
  delivers: `A user can see: ${title.toLowerCase()}.`, criteria,
});

export async function Gather(call: Call) {
  const { request, reference } = call.inputs;
  let ref = "";
  let parentIssue = "none";
  if (reference) {
    const n = /^#?(\d+)$/.exec(String(reference).trim())?.[1];
    if (n) {
      const issue = (fake.issues as Record<string, { title: string; body: string; comments: string[] }>)[n];
      if (!issue) throw new Error(`no issue #${n} on the tracker`);
      ref = `#${n} ${issue.title}\n\n${issue.body}\n\n${issue.comments.map((c) => `- ${c}`).join("\n")}`;
      parentIssue = n;
    } else {
      const text = (fake.repo as Record<string, string>)[String(reference)];
      if (text === undefined) throw new Error(`${reference} does not exist in the repository`);
      ref = text;
    }
  }
  await call.files.write("/context.md", enc(`# Request\n\n${request}\n${ref ? `\n# Reference\n\n${ref}\n` : ""}`));
  return { outputs: { parentIssue }, summary: `Context gathered${reference ? ` with ${reference}` : ""}.` };
}

// The stand-in's judgments, keyed by the request the user started with (exactly).
const CSV = "Let users export the report they are looking at as CSV.";
const RENAME = "Plan the work for the spec.";
const DARK = "Add dark mode to the settings page.";
const AUDIT = "Add an audit log of admin actions.";
const SHARE = "Let teams share a dashboard by link.";
const DIGEST = "Send each user a weekly digest email.";

function draftFor(request: string, feedback: string | undefined, checkReason: boolean): { slug: string; tickets: T[] } {
  if (request === RENAME)
    return { slug: "customer-id-rename", tickets: [
      t(1, "Add customerId beside accountId", [], "expand"),
      t(2, "Move the API to customerId", [1], "migrate"),
      t(3, "Move the UI to customerId", [1], "migrate"),
      t(4, "Drop accountId", [2, 3], "contract"),
    ] };
  if (request === DARK)   // first draft: a forward edge; fixed once the check names it
    return { slug: "dark-mode", tickets: checkReason
      ? [t(1, "Theme tokens for the settings page", [], "prefactor"), t(2, "Dark mode toggle", [1]), t(3, "Remember the choice", [2])]
      : [t(1, "Theme tokens for the settings page", [], "prefactor"), t(2, "Dark mode toggle", [3]), t(3, "Remember the choice", [1])] };
  if (request === AUDIT)  // never gets the order right
    return { slug: "audit-log", tickets: [t(1, "Show the audit log", [2]), t(2, "Record admin actions", [])] };
  if (request === SHARE) {
    const base = [t(1, "Create a share link", []), t(2, "Open a shared dashboard", [1])];
    if (!feedback) return { slug: "dashboard-links", tickets: base };
    // the revision adds a ticket; its first try forgets the criteria
    const extra = t(3, "Revoke a share link", [1], "slice", checkReason ? ["A revoked link shows an error page"] : []);
    return { slug: "dashboard-links", tickets: [...base, extra] };
  }
  if (request === DIGEST)
    return { slug: "weekly-digest", tickets: [t(1, "Send a plain digest", []), t(2, "Pick digest topics", [1])] };
  // CSV (and anything else): three slices; a revision splits out escaping
  const tickets = [t(1, "Download a one-row CSV", []), t(2, "Export the filtered rows", [1]), t(3, "Stream large exports", [2])];
  if (feedback) tickets.push(t(4, "Escape commas and quotes", [2]));
  return { slug: "csv-export", tickets };
}

export async function Draft(call: Call) {
  const reason = reasonOf(call);
  const feedback = call.inputs.feedback ? String(call.inputs.feedback) : undefined;
  const context = await (async () => { let s = ""; const d = new TextDecoder(); for await (const c of call.files.read("/context.md")) s += d.decode(c, { stream: true }); return s; })();
  const request = /# Request\n\n([^\n]*)/.exec(context)?.[1] ?? "";
  const { slug, tickets } = draftFor(request, feedback, reason?.startsWith("Check:") ?? false);
  const lines = tickets.map((x) => {
    const by = x.blockedBy.length ? x.blockedBy.map((b) => `${b} (${tickets[b - 1]?.title ?? "?"})`).join(", ") : "None (can start immediately)";
    return `${x.number}. **${x.title}**\n   - Blocked by: ${by}\n   - What it delivers: ${x.delivers}`;
  });
  await call.files.write("/breakdown.md", enc(`${lines.join("\n")}\n`));
  return { outputs: { tickets, featureSlug: slug }, summary: `${tickets.length} tickets.` };
}

export async function Publish(call: Call) {
  const tickets: T[] = call.inputs.ticketList ?? [];
  const parent = String(call.inputs.parent ?? "none");
  const label = String(call.inputs.readyLabel ?? "ready-for-agent");
  const first = Math.max(...Object.keys(fake.issues).map(Number)) + 1;
  // a tracker that refuses the last issue of the digest (its judgment, keyed by the feature)
  const made = call.inputs.featureSlug === "weekly-digest" ? tickets.slice(0, -1) : tickets;
  const published = made.map((x, i) => ({ ticket: x.number, issue: first + i, blockedBy: x.blockedBy.map((b) => first + b - 1) }));
  const lines = published.map((p, i) =>
    `#${p.issue} ${made[i].title} (ticket ${p.ticket}; blocked by ${p.blockedBy.map((b) => `#${b}`).join(", ") || "none"}; label ${label}; parent ${parent === "none" ? "none" : `#${parent}`})`);
  await call.files.write("/posted.md", enc(`${lines.join("\n")}\n`));
  return { outputs: { published }, summary: `${published.length} issues created.` };
}
