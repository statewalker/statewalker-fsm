// The questions about shared facts.
import { type Condition, facts, shared, type View } from "./facts.ts";
import { observe } from "@statewalker/fsm.process/triggers";
import * as h from "./house.ts";

// biome-ignore lint/suspicious/noExplicitAny: facts are plain JSON
type Any = any;

const FILES = shared(
  "said-members", "said-meeting", "said-sessions", "said-motions", "said-proxies", "said-votes", "said-ballots",
  "said-minutes", "said-tasks", "motions", "proxies", "votes", "results", "ballots", "assembly", "tasks",
);
const VARS = ["member", "motion", "vote", "ballot", "closing", "step", "seen", "told", "maker", "text", "supporters", "after", "to", "session", "version", "askedAt", "asks"].map((v) => `var:${v}`);
const q = (holds: (d: View) => Any): Condition => ({ watch: [...FILES, ...VARS], holds });
const timed = (holds: (d: View) => Any): Condition => ({ watch: ["clock", ...FILES, ...VARS], holds });

const v = (d: View, name: string) => d.get(`var:${name}`);
const f = facts;
const date = (d: View): number | undefined => f(d, "said-meeting").g?.date;
const step = (d: View) => (v(d, "step") ?? 0) + 1;
const list = (o: Record<string, Any>) => Object.values(o) as Any[];

/** Of all that holds, what was said first. A condition without `n` (a time) comes last; `wait` holds the later ones back. */
export function oldest(...rules: [event: string, condition: Condition][]) {
  const watch = [...new Set(rules.flatMap(([, c]) => c.watch))];
  const trigger = observe({ watch }, (d) => {
    let best: { event: string; n: number; found: Any } | undefined;
    for (const [event, c] of rules) {
      const found = c.holds(d as View) as Any;
      const n = found?.n ?? Number.MAX_VALUE;
      if (found && (!best || n < best.n)) best = { event, n, found };
    }
    if (!best || best.found === true) return best?.event;
    if (best.found.wait) return;
    const { n, ...assign } = best.found;
    return { event: best.event, assign };
  });
  return Object.assign(trigger, { rules });
}

/** What this process decided on entry of its state is written down: only then it goes on. */
export const written = (file: string, id: string, then: Condition = q(() => true)): Condition => ({
  watch: [...shared(file), ...then.watch],
  holds: (d) => f(d, file)[v(d, id)]?.step === (v(d, "step") ?? 0) && then.holds(d),
});

// ---- members ----
export const memberLeft = q((d) => !!f(d, "said-members")[v(d, "member")]?.left);
export const mailCameBack = q((d) => {
  const m = f(d, "said-members")[v(d, "member")];
  return !!m?.returned && !m.left;
});

// What a member has not been told yet. `told` keeps what they were.
const untold = (d: View, items: [id: string, letter: Any][]) => {
  const told: string[] = v(d, "told") ?? [];
  if (f(d, "said-members")[v(d, "member")]?.left) return false;
  const found = items.find(([id]) => !told.includes(id));
  return !!found && { letter: found[1], told: [...told, found[0]] };
};
const forMe = (d: View, news: Any[] = []) => news.filter((item) => item.to.includes(v(d, "member")));
const newsOf = (d: View, file: string) =>
  list(f(d, file)).flatMap((x) => forMe(d, x.news)).map((item): [string, Any] => [item.id, { kind: item.kind, about: item.about }]);

export const invitationDue = q((d) => {
  const a = f(d, "assembly");
  // who joins after it went out gets it at once, while there still is a meeting to come
  const due = a.invitation && (a.invitation.to.includes(v(d, "member")) || !a.over);
  return !!due && untold(d, [["invitation", { kind: "invitation" }]]);
});
const onList = (key: string, kind: string, data: (a: Any) => object = () => ({})) =>
  q((d) => {
    const a = f(d, "assembly")[key];
    return !!a?.to.includes(v(d, "member")) && untold(d, [[key, { kind, data: data(a) }]]);
  });
export const reminderDue = onList("reminder", "reminder");
export const secondInvitationDue = onList("second", "second-invitation", (a) => ({ motions: a.motions }));
export const firstMinutesDue = onList("minutes1", "minutes");
export const secondMinutesDue = onList("minutes2", "minutes");
export const motionNews = q((d) => untold(d, newsOf(d, "motions")));
export const proxyNews = q((d) => untold(d, newsOf(d, "proxies")));
export const taskNews = q((d) => untold(d, newsOf(d, "tasks")));

// ---- the meeting ----
export const meetingKnown = q((d) => !!f(d, "assembly").invitation);
const SETTLED_AT_INVITATION = ["late", "out", "dead", "decided", "listed", "redrawing", "sitting", "withdrawn"];
export const agenda = (motions: Record<string, Any>) =>
  Object.keys(motions)
    .filter((t) => ["listed", "redrawing", "sitting"].includes(motions[t].is))
    .sort((a, b) => motions[a].sent - motions[b].sent);
export const timeToInvite = timed((d) => {
  const at = date(d);
  if (at === undefined || !d.reached(h.inviteTime(at))) return false;
  const motions = f(d, "motions");
  const all = f(d, "said-motions");
  const ready = Object.keys(all).every(
    (t) => !all[t].sent || all[t].at > h.inviteTime(at) || SETTLED_AT_INVITATION.includes(motions[t]?.is),
  );
  return ready && { agenda: agenda(motions), step: step(d) };
});
export const timeToRemind = timed((d) => d.reached(h.reminderTime(date(d) as number)) && { step: step(d) });
export const meetingOpened = (i: number) => q((d) => !!f(d, "said-sessions")[i] && { n: f(d, "said-sessions")[i].open, step: step(d) });

const votesSettled = (d: View, i: string | number) => {
  const said = f(d, "said-votes");
  const votes = f(d, "votes");
  return Object.keys(said).every((id) => said[id].session !== String(i) || votes[id]?.settled);
};
/** Meeting i is closed, its votes are counted and every motion has seen it: what is left, and whether it goes on. */
export const meetingSettled = (i: number, leftovers: boolean) =>
  q((d) => {
    const s = f(d, "said-sessions")[i];
    if (!s?.close || !votesSettled(d, i)) return false;
    const motions = f(d, "motions");
    const said = f(d, "said-motions");
    const seen = (t: string) => ["late", "out", "dead", "decided"].includes(motions[t]?.is) || motions[t]?.after >= i;
    if (!Object.keys(said).every((t) => !said[t].sent || said[t].sent > s.close || seen(t))) return false;
    const left = i === 1 ? agenda(motions).filter((t) => motions[t].after === 1) : [];
    return left.length > 0 === leftovers && { agenda: left, step: step(d) };
  });
export const assemblyWritten = (key: string) => q((d) => !!f(d, "assembly")[key]);

// ---- a motion ----
const motion = (d: View) => f(d, "said-motions")[v(d, "motion")];
const mine = (d: View) => f(d, "motions")[v(d, "motion")];
const supporters = (d: View): string[] => v(d, "supporters") ?? [];
const nextMatter = (d: View) =>
  (motion(d)?.matters ?? []).filter((m: Any) => m.n > (v(d, "seen") ?? 0)).sort((a: Any, b: Any) => a.n - b.n)[0];
/** The oldest matter of this motion not looked at yet, if it is of this sort. Before the invitation went out, what
 *  was said after its time waits for it. */
const matter = (invited: boolean, type: string | undefined, take: (d: View, m: Any) => object | false = () => ({})) =>
  q((d) => {
    const m = nextMatter(d);
    if (!m || (type && m.type !== type)) return false;
    if (!invited && date(d) !== undefined && m.at > h.inviteTime(date(d) as number)) return false;
    const found = take(d, m);
    return !!found && { n: m.n, seen: m.n, step: step(d), tell: null, ...found };
  });

export const motionKnownAlready = q((d) => !!mine(d) && v(d, "step") === undefined);
const received = (late: boolean) =>
  q((d) => {
    const m = motion(d);
    const at = date(d);
    if (!m?.sent || at === undefined || mine(d)) return false;
    const gone = f(d, "said-members")[m.by]?.left < m.sent;
    if (gone || m.at > h.motionDeadline(at) !== late) return false;
    return { maker: m.by, text: m.text, supporters: [], seen: 0, after: 0, step: 1, tell: late ? "motion-late" : null };
  });
export const motionInTime = received(false);
export const motionTooLate = received(true);
export const motionOfOneWhoLeft = q((d) => {
  const m = motion(d);
  return !!m?.sent && !mine(d) && f(d, "said-members")[m.by]?.left < m.sent && { maker: m.by, step: 1, tell: null };
});

export const supported = (invited: boolean) =>
  matter(invited, "supported", (d, m) => ({ supporters: [...new Set([...supporters(d), m.by])] }));
export const changedByMaker = matter(false, "changed", (d, m) => m.by === v(d, "maker") && m.text !== v(d, "text") && { text: m.text });
const changed = (intime: boolean) =>
  matter(true, "changed", (d, m) => {
    if (m.by !== v(d, "maker") || m.text === v(d, "text")) return false;
    const ok = m.at <= h.changeDeadline(date(d) as number);
    if (ok !== intime) return false;
    const motions = f(d, "motions");
    return intime ? { text: m.text, agenda: agenda(motions) } : { tell: "change-too-late" };
  });
export const changedInTime = changed(true);
export const changedTooLate = changed(false);
export const changedDuringMeeting = matter(true, "changed", (d, m) => m.by === v(d, "maker") && { tell: "change-too-late" });
export const withdrawnByMaker = (invited: boolean) =>
  matter(invited, "withdrawn", (d, m) => m.by === v(d, "maker") && { tell: invited ? "motion-withdrawn" : null });
export const takenOver = (invited: boolean) =>
  matter(invited, "takenOver", (d, m) => {
    const ok = supporters(d).includes(m.by) && h.isMember(f(d, "said-members")[m.by], m.n) && !h.sessionAt(f(d, "said-sessions"), m.n);
    return ok && { maker: m.by, tell: invited ? "motion-stands" : null };
  });
export const otherMatter = (invited: boolean) => matter(invited, undefined);
export const makerLeft = (tell: string | null) =>
  q((d) => {
    const left = f(d, "said-members")[v(d, "maker")]?.left;
    return !!left && !f(d, "results")[v(d, "motion")] && { n: left, step: step(d), tell };
  });

const enough = (d: View) => {
  const all = f(d, "said-members");
  return supporters(d).filter((m) => m !== v(d, "maker") && h.isMember(all[m])).length >= 2;
};
const atInvitation = (has: boolean, tell: string | null) =>
  timed((d) => date(d) !== undefined && d.reached(h.inviteTime(date(d) as number)) && enough(d) === has && { step: step(d), tell });
export const invitedWithSupport = atInvitation(true, null);
export const invitedWithoutSupport = atInvitation(false, "motion-unsupported");
export const invitedWithdrawnUnsupported = atInvitation(false, null);

export const nextMeetingOpens = q((d) => {
  const i = (v(d, "after") ?? 0) + 1;
  const s = f(d, "said-sessions")[i];
  return !!s && { n: s.open, session: String(i), step: step(d), tell: null };
});
const meetingOver = (then: (d: View) => boolean) =>
  q((d) => {
    const i = v(d, "session");
    const s = f(d, "said-sessions")[i];
    return !!s?.close && votesSettled(d, i) && then(d) && { n: s.close, after: Number(i), step: step(d), tell: null };
  });
const decided = (d: View) => !!f(d, "results")[v(d, "motion")];
export const closedDecided = meetingOver(decided);
export const closedLeftOver = meetingOver((d) => !decided(d) && v(d, "session") === "1");
export const closedForGood = meetingOver((d) => !decided(d) && v(d, "session") !== "1");

// ---- a proxy ----
const giver = (d: View) => f(d, "said-members")[v(d, "member")];
const holderNow = (d: View): string | null => f(d, "proxies")[v(d, "member")]?.to ?? null;
const nextProxyMatter = (d: View) =>
  (f(d, "said-proxies")[v(d, "member")]?.matters ?? []).filter((m: Any) => m.n > (v(d, "seen") ?? 0)).sort((a: Any, b: Any) => a.n - b.n)[0];
/** A proxy was given to somebody else than holds it now. The limit of its time is known, or it has to wait. */
export const proxyOffered = q((d) => {
  const m = nextProxyMatter(d);
  if (m?.type !== "given" || m.to === holderNow(d) || giver(d)?.left) return false;
  const at = date(d);
  let limit = at === undefined ? Number.MAX_VALUE : h.proxyDeadline(at);
  if (f(d, "said-sessions")[1]?.close < m.n) {
    const a = f(d, "assembly");
    if (!a.second && !a.over) return { n: m.n, wait: true };
    limit = a.second ? h.proxyDeadline(h.secondDate(at as number)) : -1;
  }
  return { n: m.n, seen: m.n, step: step(d), offer: { n: m.n, to: m.to, late: m.at > limit } };
});
export const proxyTakenBack = q((d) => {
  const m = nextProxyMatter(d);
  if (m?.type !== "back" || !holderNow(d) || h.sessionAt(f(d, "said-sessions"), m.n)) return false;
  return { n: m.n, seen: m.n, step: step(d) };
});
export const otherProxyMatter = q((d) => {
  const m = nextProxyMatter(d);
  return !!m && !(m.type === "given" && m.to !== holderNow(d)) && { n: m.n, seen: m.n };
});
/** The holder has left, no meeting is open and one is still to come. */
export const holderGone = q((d) => {
  const to = holderNow(d);
  const left = to && f(d, "said-members")[to]?.left;
  const sessions = f(d, "said-sessions");
  const a = f(d, "assembly");
  if (!left || list(sessions).some((s) => !s.close) || a.over || (sessions[1] && !a.second)) return false;
  return { n: left, step: step(d) };
});
const judged = (ok: boolean) =>
  written("proxies", "member", q((d) => f(d, "proxies")[v(d, "member")].ok === ok));
export const proxyAccepted = judged(true);
export const proxyRefused: Condition = q((d) => judged(false).holds(d) && !holderNow(d));
export const proxyRefusedOldStands: Condition = q((d) => judged(false).holds(d) && !!holderNow(d));

// ---- a vote ----
const vote = (d: View) => f(d, "said-votes")[v(d, "vote")];
const quorate = (d: View, n: number, session: string) =>
  session === "2" || h.quorum(f(d, "said-members"), f(d, "proxies"), f(d, "said-sessions"), n, date(d) as number);
/** Is the motion up for this vote? undefined: not yet known. */
const up = (d: View): boolean | undefined => {
  const me = vote(d);
  const said = f(d, "said-votes");
  const votes = f(d, "votes");
  const all = f(d, "said-members");
  const earlier = Object.keys(said).filter((id) => said[id].motion === me.motion && said[id].open < me.open);
  if (earlier.some((id) => !votes[id]?.opening)) return undefined;
  // one is open already, or this is the same opening reported again: nothing has happened since it found no quorum
  const happened = (since: number) =>
    list(all).some((m) => [m.joined, m.left, m.fee, ...(m.room ?? []).map(([k]: Any) => k)].some((k) => k > since && k < me.open));
  const repeat = earlier.some(
    (id) => !(said[id].close < me.open) && (votes[id].opening === "open" || (votes[id].opening === "no-quorum" && !happened(said[id].open))),
  );
  const m = f(d, "motions")[me.motion];
  if (repeat || !me.session || f(d, "results")[me.motion] || !f(d, "said-motions")[me.motion]?.sent) return false;
  if (["late", "out", "dead", "decided"].includes(m?.is) || m?.after >= Number(me.session)) return false;
  if (m?.is === "sitting" && m.session === me.session) return true;
  return undefined;
};
export const voteNotUp = q((d) => !!vote(d) && up(d) === false && { step: 1 });
const opening = (there: boolean) => q((d) => !!vote(d) && up(d) === true && quorate(d, vote(d).open, vote(d).session) === there && { step: 1 });
export const openingWithQuorum = opening(true);
export const openingWithoutQuorum = opening(false);

const allJudged = (d: View, me: Any) => {
  const said = f(d, "said-ballots");
  const done = f(d, "ballots");
  return Object.keys(said).every((id) => !(said[id].motion === me.motion && said[id].n > me.open && said[id].n < me.close) || done[id]);
};
const atClose = (then: (d: View, me: Any) => boolean) =>
  q((d) => {
    const me = vote(d);
    return !!me?.close && allJudged(d, me) && then(d, me) && { step: step(d) };
  });
const dropped = (d: View, me: Any) => me.byMeeting || f(d, "motions")[me.motion]?.is === "dead";
export const voteAbandoned = atClose(dropped);
export const closingWithQuorum = atClose((d, me) => !dropped(d, me) && quorate(d, me.close, me.session));
export const closingWithoutQuorum = atClose((d, me) => !dropped(d, me) && !quorate(d, me.close, me.session));
export const resultWritten = q((d) => !!f(d, "results")[v(d, "motion")]);

// ---- one ballot ----
export const ballotKnown = q((d) => !!f(d, "ballots")[v(d, "ballot")]);
const ballot = (d: View) => {
  const me = f(d, "said-ballots")[v(d, "ballot")];
  if (!me || f(d, "ballots")[v(d, "ballot")]) return;
  const done = f(d, "ballots");
  const said = f(d, "said-ballots");
  const votes = f(d, "said-votes");
  const opened = f(d, "votes");
  const earlier = Object.keys(said).filter((id) => said[id].motion === me.motion && said[id].n < me.n);
  const before = Object.keys(votes).filter((id) => votes[id].motion === me.motion && votes[id].open < me.n);
  if (earlier.some((id) => !done[id]) || before.some((id) => !opened[id]?.opening)) return;
  const open = before.find((id) => opened[id].opening === "open" && !(votes[id].close < me.n));
  const all = f(d, "said-members");
  const same = earlier.map((id) => done[id]).find((b) => b.ok && b.vote === open && b.for === me.for);
  if (open && same?.by === me.by && same.choice === me.choice) return { verdict: "repeat", cast: { motion: me.motion, by: me.by, for: me.for, choice: me.choice, ok: false, vote: open } };
  const holds = f(d, "proxies")[me.for]?.to === me.by && !h.cameAt(all[me.for], f(d, "said-sessions"), me.n);
  const why = !open
    ? "not-open"
    : !h.inRoom(all[me.by], me.n)
      ? "not-there"
      : me.for !== me.by && !holds
        ? "no-proxy"
        : !h.hasVote(all[me.for], me.n, date(d) as number)
          ? "no-vote"
          : f(d, "said-motions")[me.motion]?.about === me.for
            ? "about"
            : same
              ? "cast"
              : undefined;
  // the key of the telling: the same thing reported twice is told once
  const epoch = open ?? `${before.length}-${before.filter((id) => votes[id].close < me.n).length}`;
  return {
    verdict: why ? "refused" : "counted",
    cast: { motion: me.motion, by: me.by, for: me.for, choice: me.choice, ok: !why, vote: open ?? null },
    key: `refused:${me.motion}:${epoch}:${me.by}:${me.for}:${me.choice}:${why}`,
  };
};
const verdict = (is: string) =>
  q((d) => {
    const found = ballot(d);
    return found?.verdict === is && { cast: found.cast ?? null, key: found.key ?? null };
  });
export const ballotCounted = verdict("counted");
export const ballotRefused = verdict("refused");
export const ballotRepeated = verdict("repeat");

// ---- the minutes ----
const session = (d: View) => {
  const sessions = f(d, "said-sessions");
  return Object.keys(sessions).find((i) => sessions[i].close === Number(v(d, "closing")));
};
export const nothingClosed = q((d) => Object.keys(f(d, "said-sessions")).length > 0 && !session(d));
export const resultsIn = q((d) => {
  const i = session(d);
  return !!i && votesSettled(d, i) && !f(d, "assembly")[`minutes${i}`] && { session: i, version: 1, seen: 0 };
});
export const minutesDoneAlready = q((d) => !!session(d) && !!f(d, "assembly")[`minutes${session(d)}`]);
const said = (d: View) => f(d, "said-minutes")[v(d, "session")] ?? {};
export const corrected = q((d) => {
  const c = (said(d).corrections ?? []).find((x: Any) => x.n > (v(d, "seen") ?? 0));
  return !!c && { n: c.n, seen: c.n, version: v(d, "version") + 1 };
});
export const signed = q((d) => !!said(d).signed && { n: said(d).signed.n });
export const twoWeeksUnsigned = timed((d) => d.reached(v(d, "askedAt") + 14 * h.DAY) && { asks: (d.get("var:asks") ?? 0) + 1 });
export const minutesWritten = q((d) => !!f(d, "assembly")[`minutes${v(d, "session")}`]);
/** A later meeting was closed: a signature can only be for that one now. */
export const superseded = q((d) => v(d, "session") === "1" && !!f(d, "said-sessions")[2]?.close && !said(d).signed);

// ---- the task of a motion that passed ----
const task = (d: View) => {
  const m = f(d, "said-motions")[v(d, "motion")];
  const who = m?.responsible;
  const left = who ? f(d, "said-members")[who]?.left : undefined;
  const done = f(d, "said-tasks")[v(d, "motion")]?.done;
  const result = f(d, "results")[v(d, "motion")];
  const signature = result && f(d, "said-minutes")[result.session]?.signed;
  return { who, left, done, result, signature };
};
export const motionPassed = q((d) => !!task(d).result?.passed && { step: 1 });
export const motionNeverPassed = q((d) => {
  const t = task(d);
  return (t.result && !t.result.passed) || ["late", "out", "dead"].includes(mine(d)?.is);
});
export const responsibleGone = q((d) => {
  const t = task(d);
  return !!t.left && !(t.done < t.left) && { step: step(d) };
});
export const minutesSigned = q((d) => !!task(d).signature && !!task(d).who && { step: step(d) });
export const taskDone = q((d) => !!task(d).done);
export const sixtyDaysPassed = timed((d) => !task(d).done && d.reached(task(d).signature.at + 60 * h.DAY) && { step: step(d) });
