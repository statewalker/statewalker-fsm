// The questions the children ask. A child is the hand of one owner of acts: `member:<id>`, `motion:<id>` or `assembly`.
// It does the acts that replay.ts gives its owner one after the other, and remembers in `done` those it has had answered.
import { answered, type Condition, facts, shared, type View } from "./facts.ts";
import { replay } from "./replay.ts";

// biome-ignore lint/suspicious/noExplicitAny: facts are plain JSON
type Any = any;

// Every child asks at every change, mostly about the same log at the same time: the last answer is kept.
let last: { raw: string; now: number; found: ReturnType<typeof replay> } | undefined;
const world = (d: View) => {
  const raw = d.get("shared:/said-log.json") ?? "{}";
  const now = d.now();
  if (last?.raw !== raw || last.now !== now) last = { raw, now, found: replay(JSON.parse(raw), now) };
  d.reached(last.found.next); // wake us when the clock brings the next thing
  return last.found;
};

/** The first act of this owner that is not done and can be done now; it is given as the variable `act`. */
function nextAct(d: View, owner: string) {
  const w = world(d);
  const made = facts(d, "made");
  const done = new Set(d.get("var:done") ?? []);
  const a = w.acts.find((a: Any) => a.owner === owner && !done.has(a.key) && (!a.needs || made[a.needs]));
  if (!a) return false;
  let { op, input } = a;
  if (a.mail) {
    // A member we have not heard of yet: the mail waits until we know where to send it.
    const id = owner.slice("member:".length);
    const m = w.member(id);
    if (!m?.joined) return false;
    const { kind, about } = a.mail;
    const data = a.needs ? { ...a.mail.data, document: made[a.needs] } : a.mail.data;
    op = m.email ? "mail.send" : "office.task";
    input = m.email ? { to: id, kind, about, data } : { kind: "letter", member: id, about, data: { ...data, kind } };
  } else if (a.owner.startsWith("member:") && !w.member(owner.slice("member:".length))?.joined) return false;
  return { act: { key: a.key, op, input } };
}

const WATCH = [...shared("said-log", "made"), "var:done", "clock"];
export const memberHasLeft: Condition = { watch: [...shared("said-log"), "var:member"], holds: (d) => world(d).left(d.get("var:member")) };
export const memberDue: Condition = { watch: [...WATCH, "var:member"], holds: (d) => nextAct(d, `member:${d.get("var:member")}`) };
export const motionDue: Condition = { watch: [...WATCH, "var:motion"], holds: (d) => nextAct(d, `motion:${d.get("var:motion")}`) };
export const assemblyDue: Condition = { watch: WATCH, holds: (d) => nextAct(d, "assembly") };

const doneWith = (d: View) => [...(d.get("var:done") ?? []), d.get("var:act").key];
const withAct = (c: Condition): Condition => ({ ...c, watch: [...c.watch, "var:act", "var:done"] });
export const actAnswered = withAct(answered("act", (_answer, d) => ({ done: doneWith(d) })));
/** As `actAnswered`, for a document: its number is kept, others wait for it. */
export const documentMade = withAct(
  answered("act", (answer, d) => {
    const { key, op } = d.get("var:act");
    return op === "documents.make" && { done: doneWith(d), made: { key, document: answer.document } };
  }),
);
export const madeNoted: Condition = {
  watch: [...shared("made"), "var:made"],
  holds: (d) => !!facts(d, "made")[d.get("var:made")?.key],
};
