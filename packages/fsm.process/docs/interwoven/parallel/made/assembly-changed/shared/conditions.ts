// The questions of the general assembly, each asked in one place. The shared files:
//   said-members, said-motions, said-ballots, said-proxies, said-letters, said-meeting
//               what the outside told us, by thing: a list of { n, at, type, … }. Written by Assembly alone.
//   assembly    invited, second (the second meeting and its motions), over
//   motions     what became of each motion: on, withdrawn, gone, late, out, dead, passed, failed; its maker; its `news`;
//               the accepted `letters` (votes by letter), and the `replies` their writers are owed
//   proxies     each giver's proxies, the accepted ones, with their end
//   minutes     by meeting (1 or 2): signed
// Things happen in the order of n. Every question is asked "as of n", so the answer does not depend on when a process
// comes to ask it.
import { type Condition, facts, shared, type View } from "./facts.ts";

export const DAY = 864e5;
const HOUR = 36e5;
// biome-ignore lint/suspicious/noExplicitAny: facts are plain JSON
type Any = any;
const list = (d: View, file: string, id: string): Any[] => facts(d, file)[id] ?? [];
const find = (l: Any[], type: string) => l.find((e) => e.type === type);
const seen = (d: View) => d.get("var:seen") ?? 0;

// ---- the meeting ----

const MEETING = shared("said-meeting", "assembly");
const meeting = (d: View) => list(d, "said-meeting", "meeting");
const assembly = (d: View) => facts(d, "assembly").assembly ?? {};
const firstDate = (d: View): number | undefined => find(meeting(d), "meeting.called")?.date;
const inviteAt = (d: View) => (firstDate(d) ?? Infinity) - 21 * DAY;
/** The meetings held: [{ opened, closed }], at most two. */
export function sessions(d: View): { opened: number; closed?: number }[] {
  const out: Any[] = [];
  for (const { type, n } of meeting(d)) {
    const last = out.at(-1);
    if (type === "meeting.opened" && (!last || last.closed) && out.length < 2) out.push({ opened: n });
    if (type === "meeting.closed" && last && !last.closed) last.closed = n;
  }
  return out;
}
const isOpenAt = (d: View, n: number) => sessions(d).some((s) => s.opened < n && !((s.closed ?? Infinity) < n));
const closedBy = (d: View, n: number) => sessions(d).filter((s) => (s.closed ?? Infinity) < n).length;
const isOverAt = (d: View, n: number) => closedBy(d, n) === 2 || (closedBy(d, n) === 1 && !!assembly(d).over);
/** Between the end of the first meeting and the word whether there is a second. */
const isUnknownAt = (d: View, n: number) => closedBy(d, n) === 1 && !assembly(d).over && !assembly(d).second;
const dateAt = (d: View, n: number) => (firstDate(d) ?? Infinity) + (closedBy(d, n) ? 14 * DAY : 0);

export const meetingCalled: Condition = { watch: MEETING, holds: (d) => !!firstDate(d) };
/** Three weeks before the meeting: watched by the assembly and by every motion. */
export const invitationDue: Condition = { watch: ["clock", ...MEETING], holds: (d) => !!firstDate(d) && d.reached(inviteAt(d)) };
/** Watched by the assembly and by a motion that is withdrawn. */
export const meetingOpened: Condition = {
  watch: [...MEETING, "var:seen"],
  holds: (d) => {
    const s = sessions(d).find((x) => x.opened > seen(d));
    return !!s && { n: s.opened };
  },
};
/** Watched by the assembly and by every motion that stands. */
export const meetingClosed = (nth?: 1 | 2): Condition => ({
  watch: [...MEETING, "var:seen"],
  holds: (d) => {
    const i = sessions(d).findIndex((x) => (x.closed ?? 0) > seen(d));
    return i >= 0 && (!nth || nth === i + 1) && { n: sessions(d)[i].closed, held: i + 1 };
  },
});

// ---- the members ----

const member = (d: View, m: string) => list(d, "said-members", m);
const MEMBERS = shared("said-members");
const leftBefore = (d: View, m: string, n: number) => (find(member(d, m), "member.left")?.n ?? Infinity) < n;
/** Has a vote: a member since before the invitation, the fee paid. */
function hasVote(d: View, m: string, n: number) {
  const joined = find(member(d, m), "member.joined");
  return !!joined && joined.n < n && joined.at < inviteAt(d) && (find(member(d, m), "fee.paid")?.n ?? Infinity) < n && !leftBefore(d, m, n);
}
/** What the member did on this day of a meeting: since the last one was closed. */
const today = (d: View, m: string, n: number) => {
  const from = Math.max(0, ...sessions(d).map((s) => s.closed ?? 0).filter((c) => c < n));
  return member(d, m).filter((e) => e.n > from && e.n < n);
};
const inRoom = (d: View, m: string, n: number) =>
  today(d, m, n).filter((e) => e.type === "member.arrived" || e.type === "member.wentHome").at(-1)?.type === "member.arrived";
const wasThere = (d: View, m: string, n: number) => !!find(today(d, m, n), "member.arrived");
/** This member has left: watched by the member, the motions they made, their proxy, the proxies they hold, their tasks. */
export const memberLeft = (who: (d: View) => string | undefined, watch: string[], when: (d: View, e: Any) => boolean = () => true): Condition => ({
  watch: [...MEMBERS, ...watch],
  holds: (d) => {
    const e = find(member(d, who(d) ?? ""), "member.left");
    return !!e && when(d, e) && { n: e.n, endAt: e.at };
  },
});
const me = (d: View) => d.get("var:member");
export const iLeft = memberLeft(me, ["var:member"]);
export const mailCameBack: Condition = {
  watch: [...MEMBERS, "var:member", "var:phoned"],
  holds: (d) => !d.get("var:phoned") && !!find(member(d, me(d)), "mail.returned") && { phoned: true },
};
/** What this member should have been told by now, and was not: the invitation, the news of the motions, the reminder,
 *  the second invitation, the minutes. All the same for somebody who comes late. */
export const somethingToTell: Condition = {
  watch: ["clock", ...MEETING, ...MEMBERS, ...shared("motions", "proxies", "minutes", "said-letters", "said-motions"), "var:member", "var:told"],
  holds: (d) => {
    const told: string[] = d.get("var:told") ?? [];
    const joined = find(member(d, me(d)), "member.joined");
    const items: Any[] = [];
    if (assembly(d).invited) items.push({ key: "invitation", kind: "invitation" });
    for (const [motion, m] of Object.entries(facts(d, "motions")))
      for (const { n, kind } of m.news ?? []) if (joined.n < n) items.push({ key: `${motion}:${n}`, kind, about: motion });
    const { second } = assembly(d);
    if (second && joined.n < second.n) items.push({ key: "second", kind: "second-invitation", data: { motions: second.motions } });
    for (const [nth, { signed }] of Object.entries(facts(d, "minutes")))
      if (joined.n < signed.n) items.push({ key: `minutes${nth}`, kind: "minutes" });
    for (const [motion, m] of Object.entries(facts(d, "motions")))
      for (const r of m.replies ?? []) if (r.member === me(d)) items.push({ key: `letter:${motion}:${r.n}`, kind: r.kind, about: motion });
    // A letter on a motion nobody had sent in: there is no motion to judge it, so it is refused here.
    for (const [motion, l] of Object.entries(facts(d, "said-letters")))
      for (const e of l as Any[])
        if (e.member === me(d) && !(find(list(d, "said-motions", motion), "motion.sent")?.n < e.n))
          items.push({ key: `letter-unknown:${motion}:${e.choice}`, kind: "letter-refused", about: motion });
    if (needsReminder(d)) items.push({ key: "reminder", kind: "reminder" });
    const next = items.find((i) => !told.includes(i.key));
    return !!next && { tell: { about: null, data: {}, ...next }, told: [...told, next.key] };
  },
};
/** Seven days before: has a vote, said neither yes nor no, and has given no proxy, all as it was at that moment. */
function needsReminder(d: View) {
  const at = (firstDate(d) ?? Infinity) - 7 * DAY;
  if (!d.reached(at)) return false;
  const mine = member(d, me(d)).filter((e) => e.at < at);
  const gave = (facts(d, "proxies")[me(d)]?.list ?? []).some((p: Any) => p.at < at && !(p.endAt < at));
  return !!find(mine, "fee.paid") && (find(mine, "member.joined")?.at ?? Infinity) < inviteAt(d) && !find(mine, "attendance.said") && !gave;
}

// ---- the proxies ----

const PROXY = ["var:member", "var:seen", "var:to"];
const proxies = (d: View, m: string): Any[] => facts(d, "proxies")[m]?.list ?? [];
/** Everything said about proxies before n was decided. */
const proxiesDecided = (d: View, n: number) =>
  Object.entries(facts(d, "said-proxies")).every(([m, l]) => (l as Any[]).every((e) => e.type !== "proxy.given" || e.n > n || facts(d, "proxies")[m]?.decided >= e.n));
/** Who may cast the vote of m: the holder of their proxy, if in the room, and m was not there today. */
function holderOf(d: View, m: string, n: number) {
  const p = proxies(d, m).find((x) => x.n < n && !(x.end < n));
  return p && !wasThere(d, m, n) && inRoom(d, p.to, n) ? p.to : undefined;
}
export const proxyGiven: Condition = {
  watch: [...shared("said-proxies"), ...MEETING, ...MEMBERS, ...PROXY],
  holds: (d) => {
    const e = list(d, "said-proxies", me(d)).find((x) => x.type === "proxy.given" && x.n > seen(d));
    if (!e) return false;
    if (isUnknownAt(d, e.n)) return { n: e.n, wait: true };
    const no = isOpenAt(d, e.n) || isOverAt(d, e.n) || e.at > dateAt(d, e.n) - 48 * HOUR || leftBefore(d, e.to, e.n);
    return { n: e.n, given: { to: e.to, n: e.n, at: e.at, no } };
  },
};
export const proxyTakenBack: Condition = {
  watch: [...shared("said-proxies"), ...MEETING, ...PROXY],
  holds: (d) => {
    const e = list(d, "said-proxies", me(d)).find((x) => x.type === "proxy.takenBack" && x.n > seen(d) && !isOpenAt(d, x.n) && !isOverAt(d, x.n));
    return !!e && { n: e.n, endAt: e.at };
  },
};
export const holderLeft = memberLeft((d) => d.get("var:to"), [...MEETING, ...PROXY], (d, e) => e.n > seen(d) && !isOpenAt(d, e.n) && !isOverAt(d, e.n));
const verdict = (d: View) => facts(d, "proxies")[me(d)] ?? {};
export const proxyIs = (accepted: boolean): Condition => ({
  watch: [...shared("proxies"), ...PROXY],
  holds: (d) => verdict(d).decided === seen(d) && (proxies(d, me(d)).at(-1)?.n === seen(d)) === accepted && (!accepted || { to: proxies(d, me(d)).at(-1).to }),
});
export const proxyEnded: Condition = {
  watch: [...shared("proxies"), ...PROXY],
  holds: (d) => !!proxies(d, me(d)).at(-1)?.end,
};

// ---- the motions ----

const motion = (d: View) => d.get("var:motion");
const said = (d: View) => list(d, "said-motions", motion(d));
const sent = (d: View) => find(said(d), "motion.sent");
const MOTION = [...shared("said-motions"), ...MEETING, "var:motion", "var:seen", "var:by"];
const maker = (d: View) => d.get("var:by");
const next = (d: View, type: string, when: (e: Any) => boolean) => said(d).find((e) => e.type === type && e.n > seen(d) && when(e));
const supporters = (d: View): string[] =>
  said(d).filter((e) => e.type === "motion.supported" && e.at < inviteAt(d) && e.by !== sent(d).by).map((e) => e.by);
const beforeInvitation = (d: View, e: Any) => e.at < inviteAt(d);
const notInMeeting = (d: View, e: Any) => !isOpenAt(d, e.n) && !isOverAt(d, e.n);

export const cameLate = (late: boolean): Condition => ({
  watch: MOTION,
  holds: (d) => sent(d).at > (firstDate(d) ?? Infinity) - 28 * DAY === late && { n: sent(d).n, by: sent(d).by },
});
export const isSupported = (enough: boolean): Condition => ({
  watch: [...invitationDue.watch, ...MOTION, ...MEMBERS],
  holds: (d) => {
    if (!invitationDue.holds(d)) return false;
    const gone = (m: string) => (find(member(d, m), "member.left")?.at ?? Infinity) < inviteAt(d);
    return new Set(supporters(d).filter((m) => !gone(m))).size >= 2 === enough;
  },
});
export const makerWithdraws = (early: boolean): Condition => ({
  watch: MOTION,
  holds: (d) => {
    const e = next(d, "motion.withdrawn", (x) => x.by === maker(d) && (early ? beforeInvitation(d, x) : notInMeeting(d, x)));
    return !!e && { n: e.n };
  },
});
export const makerLeft = (early: boolean) =>
  memberLeft(maker, MOTION, (d, e) => e.n > seen(d) && (early ? beforeInvitation(d, e) : notInMeeting(d, e)));
/** `inTime`: until 15 days before the meeting. */
export const textChanged = (inTime: boolean): Condition => ({
  watch: [...MOTION, ...MEMBERS, ...shared("motions", "said-proxies", "proxies")],
  holds: (d) => {
    const e = next(d, "motion.changed", (x) => x.by === maker(d) && !beforeInvitation(d, x) && x.at <= dateAt(d, x.n) - 15 * DAY === inTime);
    if (!e) return false;
    const found = { n: e.n, agenda: motionsThat(d, "on") };
    if (!inTime) return found;
    // A new text voids the letters; the same text reported again is no new one.
    if (e.text === textBefore(d, e.n)) return { ...found, rewritten: false, voided: [] };
    const writers = [...new Set<string>(lettersOf(d).map((l) => l.member))].filter((m) => !leftBefore(d, m, e.n));
    if (!writers.every((m) => proxyDecidedFor(d, m, e.n))) return { n: e.n, wait: true };
    return { ...found, rewritten: true, voided: writers.filter((m) => letterOf(d, m, e.n)) };
  },
});
export const takenOver: Condition = {
  watch: [...MOTION, ...MEMBERS],
  holds: (d) => {
    const e = next(d, "motion.takenOver", (x) => supporters(d).includes(x.by) && !leftBefore(d, x.by, x.n) && notInMeeting(d, x));
    return !!e && { n: e.n, by: e.by };
  },
};
export const motionsThat = (d: View, is: string) => Object.entries(facts(d, "motions")).filter(([, m]) => m.is === is).map(([id]) => id);
/** What this motion did last is written down. */
export const motionNoted: Condition = {
  watch: [...shared("motions"), "var:motion", "var:seen"],
  holds: (d) => facts(d, "motions")[motion(d)]?.seen === seen(d),
};
/** Every motion sent in before the invitation knows whether it stands. */
export const motionsSorted: Condition = {
  watch: [...shared("said-motions", "motions"), ...MEETING],
  holds: (d) =>
    Object.entries(facts(d, "said-motions")).every(([id, l]) => !((find(l, "motion.sent")?.at ?? Infinity) < inviteAt(d)) || facts(d, "motions")[id]?.is) && { agenda: motionsThat(d, "on") },
};
/** No motion still has to deal with the end of this meeting. Watched by the assembly and by the minutes. */
export const motionsDealtWith: Condition = {
  watch: [...shared("motions"), ...MEETING, "var:held"],
  holds: (d) => {
    const all = Object.entries(facts(d, "motions"));
    if (all.some(([, m]) => m.is === "withdrawn" || (m.is === "on" && !(m.closed >= d.get("var:held"))))) return false;
    return {
      left: motionsThat(d, "on"),
      results: all.filter(([, m]) => m.decidedAt === d.get("var:held")).map(([id, m]) => ({ motion: id, passed: m.is === "passed" })),
    };
  },
};
export const motionsLeft = (some: boolean): Condition => ({
  watch: [...motionsDealtWith.watch],
  holds: (d) => {
    const s = motionsDealtWith.holds(d) as Any;
    return !!s && (s.left.length > 0 && d.get("var:held") === 1) === some && { left: s.left };
  },
});

// ---- the votes ----

// ---- the votes by letter ----

const LETTER = [...MOTION, ...MEMBERS, ...shared("said-letters", "said-proxies", "proxies", "motions")];
const lettersOf = (d: View): Any[] => facts(d, "motions")[motion(d)]?.letters ?? [];
/** The letter of m on this motion that is good at n, asleep or not. A proxy accepted after it voids it. */
function letterOf(d: View, m: string, n: number) {
  const l = lettersOf(d).filter((x) => x.member === m && x.n < n).at(-1);
  return l && !(l.end < n) && !proxies(d, m).some((p) => p.n > l.n && p.n < n) ? l : undefined;
}
/** The letter that counts at a vote: its writer has a vote and was not there today. */
const countedLetter = (d: View, m: string, n: number) => (hasVote(d, m, n) && !wasThere(d, m, n) ? letterOf(d, m, n) : undefined);
const proxyDecidedFor = (d: View, m: string, n: number) =>
  list(d, "said-proxies", m).every((e) => e.type !== "proxy.given" || e.n > n || facts(d, "proxies")[m]?.decided >= e.n);
/** A proxy of m stands at n. Read from what was said too: the proxy may not have written its end yet. */
function proxyStands(d: View, m: string, n: number) {
  const p = proxies(d, m).filter((x) => x.n < n).at(-1);
  if (!p || p.end < n) return false;
  const ends = (k: number) => k > p.n && k < n && !isOpenAt(d, k) && !isOverAt(d, k);
  return !list(d, "said-proxies", m).some((e) => e.type === "proxy.takenBack" && ends(e.n)) && !member(d, p.to).some((e) => e.type === "member.left" && ends(e.n));
}
/** The text the members had before n: the last one they were told of, else the one of the invitation. */
function textBefore(d: View, n: number) {
  const last = (facts(d, "motions")[motion(d)]?.news ?? []).filter((x: Any) => x.kind === "agenda-changed" && x.n < n).at(-1);
  if (last) return said(d).find((e) => e.n === last.n)?.text;
  return [sent(d), ...said(d).filter((e) => e.type === "motion.changed" && e.by === sent(d).by && beforeInvitation(d, e))].at(-1).text;
}
/** The next letter on this motion, judged. `where` the motion is: not sorted yet, on the agenda, or off it.
 *  `post` is what to write down; none for a letter reported again. */
export const letterCame = (where: "unsorted" | "agenda" | "off"): Condition => ({
  watch: LETTER,
  holds: (d) => {
    // Not sorted yet: only a letter from before the invitation is answered now, the others wait.
    const e = list(d, "said-letters", motion(d)).find((x) => x.n > seen(d) && (where !== "unsorted" || x.at < inviteAt(d)));
    if (!e) return false;
    const { n, member: m, choice } = e;
    const gone = leftBefore(d, m, n);
    if (!gone && !proxyDecidedFor(d, m, n)) return { n, wait: true };
    const joined = find(member(d, m), "member.joined");
    const why =
      isOpenAt(d, n) || isOverAt(d, n) || e.at > dateAt(d, n) - 48 * HOUR ? "time"
      : where !== "agenda" || e.at < inviteAt(d) ? "agenda"
      : gone || !joined || joined.at >= inviteAt(d) ? "member"
      : sent(d).about === m ? "about"
      : proxyStands(d, m, n) ? "proxy"
      : "";
    const meet = closedBy(d, n);
    const last = (facts(d, "motions")[motion(d)]?.replies ?? []).filter((r: Any) => r.member === m).at(-1);
    const again =
      letterOf(d, m, n)?.choice === choice ||
      (!!why && last?.kind === "letter-refused" && last.choice === choice && last.why === why && last.meet === meet);
    return { n, post: again ? null : { n, member: m, choice, why, meet } };
  },
});

// ---- the votes ----

const VOTE = [...MOTION, ...MEMBERS, ...shared("said-ballots", "said-proxies", "proxies", "motions"), "var:open"];
function hasQuorum(d: View, n: number) {
  if (sessions(d)[1]?.opened < n) return true;
  const all = Object.keys(facts(d, "said-members")).filter((m) => hasVote(d, m, n));
  return all.filter((m) => inRoom(d, m, n) || holderOf(d, m, n) || countedLetter(d, m, n)).length * 3 >= all.length;
}
export const voteOpened = (quorum: boolean): Condition => ({
  watch: VOTE,
  holds: (d) => {
    const e = next(d, "vote.opened", (x) => isOpenAt(d, x.n));
    if (!e) return false;
    if (!proxiesDecided(d, e.n)) return { n: e.n, wait: true };
    return hasQuorum(d, e.n) === quorum && { n: e.n, open: quorum ? e.n : null };
  },
});
/** The ballots of this motion up to `to`, each with `ok`: counted, or refused. */
function ballots(d: View, to = Infinity) {
  const open = d.get("var:open");
  const cast = new Set<string>();
  return list(d, "said-ballots", motion(d)).filter((b) => b.n < to).map((b) => {
    const ok =
      !!open && open < b.n && inRoom(d, b.by, b.n) && !leftBefore(d, b.by, b.n) && hasVote(d, b.for, b.n) && sent(d)?.about !== b.for &&
      !cast.has(b.for) && (b.by === b.for || holderOf(d, b.for, b.n) === b.by);
    if (ok) cast.add(b.for);
    return { ...b, ok };
  });
}
export const ballotRefused: Condition = {
  watch: VOTE,
  holds: (d) => {
    const b = ballots(d).find((x) => x.n > seen(d) && !x.ok);
    return !!b && { n: b.n, refused: { by: b.by, for: b.for } };
  },
};
/** The vote is closed: with a quorum it is decided, without one nothing counts. */
export const voteClosed = (quorum: boolean): Condition => ({
  watch: VOTE,
  holds: (d) => {
    const e = next(d, "vote.closed", () => true);
    if (!e || hasQuorum(d, e.n) !== quorum) return false;
    if (!quorum) return { n: e.n, open: null };
    const letters = Object.keys(facts(d, "said-members")).map((m) => countedLetter(d, m, e.n)).filter(Boolean);
    const votes = [...ballots(d, e.n).filter((b) => b.ok), ...letters];
    const of = (c: string) => votes.filter((b) => b.choice === c).length;
    const [yes, no, abstain] = [of("yes"), of("no"), of("abstain")];
    const passed = sent(d).changesArticles ? yes > 0 && yes * 4 >= (yes + no) * 3 : yes > no;
    return { n: e.n, open: null, result: { yes, no, abstain, passed }, end: passed ? "passed" : "failed", decidedAt: closedBy(d, e.n) + 1 };
  },
});

// ---- the minutes ----

const MINUTES = [...MEETING, "var:closing", "var:seen", "var:askedAt"];
const nextWord = (d: View, type: string) => {
  const e = meeting(d).find((x) => x.type === type && x.n > seen(d));
  const over = sessions(d).find((s) => (s.closed ?? 0) > d.get("var:closing"))?.closed ?? Infinity;
  return !!e && e.n < over && { n: e.n, signedAt: e.at };
};
export const isClosing: Condition = {
  watch: MINUTES,
  holds: (d) => {
    const i = sessions(d).findIndex((s) => s.closed === d.get("var:closing"));
    return i >= 0 && { n: d.get("var:closing"), held: i + 1 };
  },
};
export const corrected: Condition = { watch: MINUTES, holds: (d) => nextWord(d, "minutes.corrected") };
export const signed: Condition = { watch: MINUTES, holds: (d) => nextWord(d, "minutes.signed") };
/** Asked 14 days ago, and again and again. */
export const fortnightOver: Condition = { watch: ["clock", "var:askedAt"], holds: (d) => d.reached(d.get("var:askedAt") + 14 * DAY) };
export const laterMeetingClosed: Condition = {
  watch: MINUTES,
  holds: (d) => sessions(d).some((s) => (s.closed ?? 0) > d.get("var:closing")),
};

// ---- the task of the responsible person ----

const TASK = [...shared("motions", "minutes", "said-motions"), "var:motion", "var:seen", "var:responsible"];
export const motionPassed: Condition = {
  watch: TASK,
  holds: (d) => facts(d, "motions")[motion(d)]?.is === "passed" && { responsible: sent(d).responsible },
};
export const motionFell: Condition = {
  watch: TASK,
  holds: (d) => ["gone", "late", "out", "dead", "failed"].includes(facts(d, "motions")[motion(d)]?.is),
};
export const taskDone: Condition = { watch: TASK, holds: (d) => !!find(said(d), "task.done") };
export const responsibleLeft = memberLeft((d) => d.get("var:responsible"), TASK);
const signedFor = (d: View) => facts(d, "minutes")[facts(d, "motions")[motion(d)]?.decidedAt]?.signed;
export const minutesSigned: Condition = { watch: TASK, holds: (d) => !!signedFor(d) };
export const sixtyDaysOver: Condition = { watch: ["clock", ...TASK], holds: (d) => d.reached(signedFor(d)?.at + 60 * DAY) };
