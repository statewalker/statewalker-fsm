// A case led by one plain agent and one person, the lead. The log is the only record: everything else follows from it.
// The agent gets the process, its owner's answers, the plan and the whole log each time; it keeps nothing of its own, so a
// case can be left and taken up on any machine. Nothing goes out but through the lead.
import { when } from "../small-guide/agents.ts";
import { list, obj, text } from "../small-guide/ask.ts";
import { planText } from "../small-guide/plan.ts";

// biome-ignore lint/suspicious/noExplicitAny: plans and logs are plain JSON
type Json = any;
export type Entry = { at: number; kind: string } & Json;
export type Case = {
  source: string;
  answers: { question: string; answer: string }[];
  plan?: Json;
  /** The lead leads the case as always and writes to people themselves; what the agent proposes is only compared. */
  alongside?: boolean;
  /** The most the agent may cost, in dollars. */
  limit?: number;
  /** The day on which the folder is to be deleted. */
  deleteBy?: string;
  log: Entry[];
};
export type Turn = {
  messages: { to: string; text: string; why: string }[];
  withdraw: string[];
  askLead: string;
  wakeAt: string;
  ended: string;
};
type Item = { id: string; at: number } & Json;
export type State = {
  people: Record<string, string>;
  drafts: Item[];
  questions: Item[];
  /** The agent holds that the case is over; the lead has not said yet. */
  ended?: Item;
  closed: boolean;
  wakeAt?: number;
  /** Something came that the agent has not seen. */
  unseen: boolean;
};

/** What wakes the agent. That a draft was sent as it stood is no news; it is told with the next thing. */
const NEWS = ["start", "joined", "from", "drop", "answer", "keep", "tell"];
export function stateOf(log: Entry[]): State {
  const s: State = { people: {}, drafts: [], questions: [], closed: false, unseen: false };
  log.forEach((e, n) => {
    if (NEWS.includes(e.kind)) s.unseen = true;
    if (e.people) Object.assign(s.people, e.people);
    if (e.kind === "turn") {
      s.unseen = false;
      s.wakeAt = e.wakeAt;
      s.drafts = s.drafts.filter((d) => !e.withdraw.includes(d.id));
      e.messages.forEach((m: Json, i: number) => {
        s.drafts.push({ id: `${n}.${i + 1}`, at: e.at, ...m });
      });
      if (e.askLead) s.questions.push({ id: `${n}.q`, at: e.at, text: e.askLead });
      if (e.ended) s.ended = { id: `${n}.end`, at: e.at, text: e.ended };
    }
    if (["send", "drop", "mark"].includes(e.kind))
      s.drafts = s.drafts.filter((d) => d.id !== e.draft);
    if (e.kind === "answer") s.questions = s.questions.filter((q) => q.id !== e.question);
    // Something new: whether it is over is to be judged again.
    if (e.kind === "from" || e.kind === "keep") s.ended = undefined;
    if (e.kind === "close") s.closed = true;
  });
  return s;
}
/** Whether the agent has to look at the case now. */
export const isDue = (s: State, now: number) =>
  !s.closed && (s.unseen || (s.wakeAt !== undefined && s.wakeAt <= now));

/** The log as the agent and the lead read it; with `person`, only what was said with them. */
export function talk(log: Entry[], person?: string): string {
  return log
    .flatMap((e) => {
      const at = `[${when(e.at)}]`;
      if (e.kind === "from" && (!person || e.from === person))
        return [`${at} From ${e.from}: ${e.text}`];
      if (e.kind === "send" && (!person || e.to === person))
        return [
          `${at} To ${e.to}: ${e.text}${!person && e.changed ? `\n(The lead changed this message${e.why ? `: ${e.why}` : ""}.)` : ""}`,
        ];
      if (person) return [];
      if (e.kind === "start" && e.text) return [`${at} The case begins: ${e.text}`];
      if (e.kind === "mark")
        return [`${at} You proposed to ${e.to}, which was NOT sent: ${e.text}`];
      if (e.kind === "joined") return [`${at} Now takes part: ${roles(e.people)}`];
      if (e.kind === "drop")
        return [
          `${at} The lead did NOT send a message to ${e.to}${e.why ? ` (${e.why})` : ""}: ${e.text}`,
        ];
      if (e.kind === "answer") return [`${at} You asked the lead: ${e.asked}\nThe lead: ${e.text}`];
      if (e.kind === "tell") return [`${at} The lead to you: ${e.text}`];
      if (e.kind === "keep") return [`${at} The lead does not close the case: ${e.text}`];
      if (e.kind === "close") return [`${at} The lead closes the case.`];
      return [];
    })
    .join("\n\n");
}
const roles = (people: Record<string, string>) =>
  Object.entries(people)
    .map(([p, r]) => `${p} (${r})`)
    .join(", ");

export function question(c: Case, now: number): { system: string; prompt: string; schema: Json } {
  const s = stateOf(c.log);
  const people = Object.keys(s.people);
  const system = `You coordinate one case of the process below with real people, from its start to its end. Nobody else watches over it: what you do not send is not sent, and what you forget is forgotten.

<process>
${c.source}
</process>
${
  c.answers.length
    ? `\n<settled-by-its-owner>\n${c.answers.map((a) => `- ${a.question}\n  ${a.answer}`).join("\n")}\n</settled-by-its-owner>\n`
    : ""
}${
  c.plan
    ? `\n<plan>\nThis plan was made from the text and those answers. It is there to help you; the text counts.\n${planText(c.plan)}</plan>\n`
    : ""
}
How you work: each time you are woken you see the time and everything that was said so far. Do what is due, then rest by returning:
- \`messages\`: what to send now, each \`to\` one of the people by their name, with its \`text\`, and \`why\` you send it, for the lead: also who said, and when, what you state in it, above all if somebody else said it or you wrote it to somebody else. The people read nothing but your messages. ${
    c.alongside
      ? 'This time they are proposals only: the lead leads the case and writes to people themselves, and compares what you would have written. None of your messages goes out. What was really sent stands in the log as "To …"; go by that, and propose what is still to be said after it.'
      : "The lead of the case looks at each message before it goes out and may change or drop it; you hear of that."
  }
- \`withdraw\`: the ids of drafts that still wait for the lead and should not go out any more, because something new came. If one needs other words, withdraw it and write it anew. A draft you leave stays as it is: do not write it twice.
- \`askLead\`: what you want the lead to settle, or "".
- \`wakeAt\`: when to wake you even if nobody writes (ISO, UTC), or "" for only when somebody writes.
- \`ended\`: how the case ended, once it has, in a sentence; else "".
Before you say that somebody has not answered, look what they wrote last. Write short and friendly, give times in UTC, and make up nothing.`;
  const waiting = [
    ...s.drafts.map((d) => `- draft ${d.id}, to ${d.to}, NOT sent yet: ${d.text}`),
    ...s.questions.map((q) => `- your question to the lead, not answered yet: ${q.text}`),
  ];
  return {
    system,
    schema: obj({
      messages: list(obj({ to: { type: "string", enum: people }, text, why: text })),
      withdraw: list(text),
      askLead: text,
      wakeAt: text,
      ended: text,
    }),
    prompt: `<people>
${Object.entries(s.people)
  .map(([p, r]) => `- ${p}: ${r}`)
  .join("\n")}
</people>

<so-far>
${talk(c.log) || "Nothing yet."}
</so-far>
${waiting.length ? `\n<waiting-for-the-lead>\n${waiting.join("\n")}\n</waiting-for-the-lead>\n` : ""}
It is now ${when(now)}. ${s.unseen ? "Something new came since you looked last." : "Nobody wrote; you are woken because the time has come."}`,
  };
}

/** What the agent returned, as an entry of the log. Nothing of it counts that does not fit the case. */
export function turned(c: Case, r: Turn, now: number, usd = 0): Entry {
  const s = stateOf(c.log);
  const t = r.wakeAt
    ? Date.parse(/Z|[+-]\d\d:?\d\d$/.test(r.wakeAt) ? r.wakeAt : `${r.wakeAt.replace(" ", "T")}Z`)
    : Number.NaN;
  const known = r.messages.filter((m) => m.to in s.people && m.text.trim());
  return {
    at: now,
    kind: "turn",
    messages: known,
    withdraw: r.withdraw.filter((id) => s.drafts.some((d) => d.id === id)),
    askLead: r.askLead,
    ended: r.ended,
    // A time gone by would wake it again and again.
    ...(Number.isNaN(t) ? {} : { wakeAt: Math.max(t, now + 6e4) }),
    ...(usd ? { usd: Math.round(usd * 1e4) / 1e4 } : {}),
  };
}

export const VERDICTS = ["same", "better", "worse", "grave"];
/** What a case run alongside has shown so far. */
export function tally(c: Case) {
  const of = (kind: string) => c.log.filter((e) => e.kind === kind);
  const turns = of("turn");
  const marks = of("mark");
  const count = (v: string) => marks.filter((m) => m.verdict === v).length;
  return {
    proposals: turns.reduce((n, t) => n + t.messages.length, 0),
    ...Object.fromEntries(VERDICTS.map((v) => [v, count(v)])),
    overtaken: turns.reduce((n, t) => n + t.withdraw.length, 0),
    unmarked: stateOf(c.log).drafts.length,
    missed: of("missed").length,
    questions: turns.filter((t) => t.askLead).length,
    looks: turns.length,
    usd: usdOf(c),
    grave: marks.filter((m) => m.verdict === "grave"),
    worse: marks.filter((m) => m.verdict === "worse"),
    missing: of("missed"),
  } as Json;
}
export const usdOf = (c: Case) =>
  Math.round(c.log.reduce((n, e) => n + (e.usd ?? 0), 0) * 100) / 100;

/** The lead's acts, checked against the case as it is. */
export function act(log: Entry[], now: number, x: Json): Entry {
  const s = stateOf(log);
  if (s.closed) throw new Error("the case is closed");
  const find = (items: Item[], id: string, what: string) => {
    const it = items.find((i) => i.id === id);
    if (!it) throw new Error(`there is no ${what} ${id} waiting`);
    return it;
  };
  if (x.kind === "send" || x.kind === "drop") {
    const d = find(s.drafts, x.draft, "draft");
    const changed = x.kind === "send" && !!x.text && x.text !== d.text;
    return {
      at: now,
      kind: x.kind,
      draft: d.id,
      to: d.to,
      text: changed ? x.text : d.text,
      ...(changed ? { changed, proposed: d.text } : {}),
      ...(x.why ? { why: x.why } : {}),
    };
  }
  if (x.kind === "mark") {
    const d = find(s.drafts, x.draft, "proposal");
    if (!VERDICTS.includes(x.verdict)) throw new Error(`say how it was: ${VERDICTS.join(", ")}`);
    if (x.verdict !== "same" && !x.note?.trim()) throw new Error("say in a few words why");
    return {
      at: now,
      kind: "mark",
      draft: d.id,
      to: d.to,
      text: d.text,
      verdict: x.verdict,
      note: x.note,
    };
  }
  if (x.kind === "wrote") {
    if (!(x.to in s.people)) throw new Error(`${x.to} does not take part yet; join them first`);
    if (!x.text?.trim()) throw new Error("no words given");
    return { at: now, kind: "send", to: x.to, text: x.text };
  }
  if (x.kind === "answer") {
    const q = find(s.questions, x.question, "question");
    return { at: now, kind: "answer", question: q.id, asked: q.text, text: x.text };
  }
  if (x.kind === "from" && !(x.from in s.people))
    throw new Error(`${x.from} does not take part yet; join them first`);
  if (["from", "tell", "missed"].includes(x.kind) && !x.text?.trim())
    throw new Error("no words given");
  return { at: now, ...x };
}
