// Scripted stand-ins of the agent states. They decide only from what the real agent also reads:
// the prompt's inputs, the files in the agent folder, and the fakes (a JSON copy of fixtures/).
import fakes from "./fakes.json";

type Call = {
  prompt: string;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
type Ticket = { id: string; title: string; slug: string; blockedBy: string[]; delivers: string; criteria: string[] };

const enc = (s: string) => [new TextEncoder().encode(s)];
const read = async (call: Call, p: string) => {
  try {
    let s = "";
    const d = new TextDecoder();
    for await (const c of call.files.read(p)) s += d.decode(c, { stream: true });
    return s || undefined;
  } catch {
    return undefined;
  }
};
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  try {
    return m ? JSON.parse(m[1]) : undefined;
  } catch {
    return undefined;
  }
};
// The reason only: the engine writes it between the header and "Fix exactly this."
const rejection = (prompt: string) =>
  /## Your previous attempt was rejected\n\n([\s\S]*?)\n\nFix exactly this\./.exec(prompt)?.[1] ?? "";
const repoFiles = fakes.repo as Record<string, string>;
const trackerFiles = fakes.tracker as Record<string, string>;

export async function Gather(call: Call) {
  const context: string = input(call.prompt, "context") ?? "";
  const reference: string | undefined = input(call.prompt, "reference");
  let refText = "None";
  let parentIssue: string | undefined;
  if (reference) {
    const issue = /(?:issue\s*#?|#|\/issues\/)(\d+)\s*$/i.exec(reference.trim());
    if (issue) {
      const raw = trackerFiles[`issues/${issue[1]}.json`];
      if (raw) {
        const j = JSON.parse(raw);
        parentIssue = String(j.id);
        refText = `Issue #${j.id} "${j.title}": ${j.body}\n\nComments:\n${j.comments.map((c: string) => `- ${c}`).join("\n")}`;
      } else refText = `The reference ${reference} could not be read.`;
    } else {
      const spec = repoFiles[reference.replace(/^\.?\//, "")];
      refText = spec ?? `The reference ${reference} could not be read.`;
      if (!spec && !context.trim()) throw new Error(`Nothing to break down: no context and ${reference} is unreadable`);
    }
  }
  if (!context.trim() && refText === "None") throw new Error("Nothing to break down: no context and no reference");
  const text = [
    "## Goal",
    context.split(/\.\s/)[0] || refText.split(/\.\s/)[0],
    "",
    "## Requirements",
    ...`${context} ${refText}`
      .split(/(?<=\.)\s+/)
      .filter((s) => s.trim().length > 3)
      .map((s) => `- ${s.trim()}`),
    "",
    "## Constraints",
    "- None stated beyond the requirements.",
    "",
    "## Reference",
    refText,
    "",
  ].join("\n");
  await call.files.write("/context.md", enc(text));
  return { outputs: parentIssue ? { parentIssue } : {}, summary: "context gathered" };
}

export async function Explore(call: Call) {
  const repo: string = input(call.prompt, "repo") ?? "";
  if (!/\/repo\/?$/.test(repo)) throw new Error(`The codebase ${repo} does not exist`);
  const text = [
    "## Glossary",
    ...repoFiles["GLOSSARY.md"].split("\n").filter((l) => l.startsWith("- ")),
    "",
    "## ADRs",
    "- ADR 0003: every amount is integer cents (`amountCents`).",
    "",
    "## Prefactoring",
    "- Extract the payment step out of checkout so a gift card Redemption can be applied before charging.",
    "",
  ].join("\n");
  await call.files.write("/exploration.md", enc(text));
  return { outputs: {}, summary: "explored" };
}

const giftCards = (prefactor: boolean, split: boolean): Ticket[] => {
  const pre: Ticket[] = prefactor
    ? [{ id: "T1", title: "Extract the payment step from checkout", slug: "extract-payment-step", blockedBy: [], delivers: "Checkout behaves exactly as before, with the payment step separate so a Redemption can run before charging.", criteria: ["Existing checkout tests pass unchanged"] }]
    : [];
  const p = prefactor ? ["T1"] : [];
  const tickets: Ticket[] = [
    ...pre,
    { id: "T2", title: "Buy a gift card", slug: "buy-gift-card", blockedBy: p, delivers: "A customer buys a Gift card and receives its code; a Ledger entry records the amount in cents.", criteria: ["A bought Gift card has a code and a balance", "A Ledger entry is written"] },
    { id: "T3", title: "Redeem a gift card at checkout", slug: "redeem-gift-card", blockedBy: ["T2", ...p], delivers: "A customer applies a Gift card at checkout, fully or partly; each Redemption writes a Ledger entry.", criteria: ["Partial Redemption leaves the rest as balance", "A Ledger entry is written per Redemption"] },
  ];
  if (split)
    tickets.push({ id: "T4", title: "Show the gift card balance", slug: "show-balance", blockedBy: ["T2"], delivers: "The account page shows each Gift card's remaining balance.", criteria: ["The balance shown matches the Ledger"] });
  return tickets;
};
const wideRefactor = (): Ticket[] => [
  { id: "T1", title: "Expand: add amountCents beside amount", slug: "expand-amount-cents", blockedBy: [], delivers: "Every Order carries both amount and amountCents, kept in sync; nothing breaks.", criteria: ["Both fields are written and read back equal"] },
  { id: "T2", title: "Migrate orders to amountCents", slug: "migrate-orders", blockedBy: ["T1"], delivers: "The orders package reads and writes only amountCents; CI stays green.", criteria: ["No caller in orders uses amount"] },
  { id: "T3", title: "Migrate payments to amountCents", slug: "migrate-payments", blockedBy: ["T1"], delivers: "The payments package reads and writes only amountCents; CI stays green.", criteria: ["No caller in payments uses amount"] },
  { id: "T4", title: "Contract: remove amount", slug: "contract-amount", blockedBy: ["T2", "T3"], delivers: "The old amount field is gone; only amountCents remains.", criteria: ["No caller of amount remains", "CI is green"] },
];

export async function Draft(call: Call) {
  const context = (await read(call, "/context.md")) ?? "";
  const exploration = await read(call, "/exploration.md");
  const round = Number(input(call.prompt, "round") ?? 1);
  const reason = rejection(call.prompt);
  const wide = /\b(rename|retype)\b/i.test(context);
  // "keep the rest": a split asked for in an earlier round stays (the previous tickets.json is in the folder)
  const previous = reason ? ((await read(call, "/tickets.json")) ?? "") : "";
  const split = /\bsplit\b/i.test(reason) || /"show-balance"/.test(previous);
  // A breakdown whose author insists two slices are mutually dependent: the stand-in draws the cycle
  // (always when the author insists, else until a reason names the cycle).
  const mutual = /mutually dependent/i.test(context);
  const insists = /insists/i.test(context);
  const cycle = mutual && (insists || !/cycle/i.test(reason));
  let tickets = wide ? wideRefactor() : giftCards(!!exploration && /Prefactoring\n- (?!None)/.test(exploration), split);
  if (cycle && !wide) {
    tickets = tickets.map((t) => (t.id === "T2" ? { ...t, blockedBy: [...t.blockedBy, "T3"] } : t));
  }
  const num = new Map(tickets.map((t, i) => [t.id, String(i + 1)]));
  const breakdown = tickets
    .map((t, i) => `${i + 1}. **${t.title}**: Blocked by: ${t.blockedBy.length ? t.blockedBy.map((b) => num.get(b)).join(", ") : "None"}. What it delivers: ${t.delivers}`)
    .join("\n");
  await call.files.write("/tickets.json", enc(JSON.stringify(tickets, null, 2) + "\n"));
  await call.files.write("/breakdown.md", enc(breakdown + "\n"));
  return {
    outputs: { featureSlug: wide ? "amount-in-cents" : "gift-cards", draftedRound: round },
    summary: `${tickets.length} tickets, round ${round}`,
  };
}

export async function PublishTracker(call: Call) {
  const tracker = input(call.prompt, "tracker") as { doc?: string } | undefined;
  if (!tracker?.doc) throw new Error("No tracker doc to read");
  const order = (input(call.prompt, "order") ?? []) as { number: string; title: string }[];
  let next = Number(trackerFiles["next-id.txt"]);
  const ids = order.map(() => next++);
  const lines = order.map((o, i) => `${o.number} -> #${ids[i]} ${o.title}`);
  await call.files.write("/published.md", enc(lines.join("\n") + "\n"));
  return { outputs: { issueIds: ids }, summary: `${ids.length} issues` };
}
