// The general assembly of Tarn Hollow Community Energy (source.md).
//
// Two scripts:
//   assembly  one run, for the whole year. It takes the events one by one and keeps the clock.
//             Its state is rebuilt on every run from the journal (the events and the times), so it
//             never depends on a half-written database. What has to be done it hands on as "act".
//   delivery  one run for each thing to be done outside, so that a system that is down holds up
//             only that one thing, and never the meeting.

const HOUR = 36e5;
const DAY = 24 * HOUR;

const TYPES = [
  "member.joined", "member.left", "fee.paid", "meeting.called", "motion.sent", "motion.supported",
  "motion.changed", "motion.withdrawn", "motion.takenOver", "mail.returned", "attendance.said",
  "proxy.given", "proxy.takenBack", "meeting.opened", "member.arrived", "member.wentHome",
  "vote.opened", "ballot.cast", "vote.closed", "meeting.closed", "minutes.corrected",
  "minutes.signed", "task.done", "letter.vote",
];

export const scripts = {
  async assembly(first, step, env) {
    const a = assembly();

    async function carryOut() {
      const acts = a.take();
      if (!acts.length) return;
      await step.do("hand-on", async () => {
        for (const act of acts) {
          if (act.gone) env.db.put("gone", act.gone, {});
          else await env.emit("act", act, `act:${act.key}`);
        }
      });
    }

    async function hear(event) {
      // What fell due before this was reported happens first.
      a.clock(event.at);
      a.hear(event);
      await carryOut();
    }

    await hear(first);
    for (;;) {
      const until = a.nextDue();
      const event = await step.waitForEvent("next", { type: TYPES, ...(until === undefined ? {} : { until }) });
      if (event) await hear(event);
      else {
        a.clock(await step.do("time", async () => env.now()));
        await carryOut();
      }
    }
  },

  async delivery(event, step, env) {
    const { key, op, input, then = [] } = event.payload;
    const to = op === "mail.send" ? input.to : op === "office.task" ? input.member : null;
    // The runner gives up after some tries; we do not: the same call, with the same key, later.
    for (;;) {
      try {
        await step.do("call", async () => {
          if (to && env.db.get("gone", to)) return; // who has left gets nothing more
          await env.call(op, input, key);
        });
        break;
      } catch {
        await step.sleep("again", "1 hour");
      }
    }
    if (then.length)
      await step.do("then", async () => {
        for (const act of then) await env.emit("act", act, `act:${act.key}`);
      });
  },
};

export function route(event) {
  if (event.type === "act") return [{ script: "delivery", id: event.payload.key, start: true }];
  if (!TYPES.includes(event.type)) return [];
  return [{ script: "assembly", id: "general-assembly", start: true }];
}

/** The rules. Pure: the same events at the same times give the same acts. */
function assembly() {
  const members = new Map();
  const motions = new Map();
  const tasks = new Map(); // motion -> { due, looking, done }
  const proxies = new Map(); // giver -> holder
  const present = new Set(); // in the room now
  const beenHere = new Set(); // have arrived at this meeting: their proxy sleeps
  const votes = new Map(); // motion -> open vote
  const letters = new Map(); // motion -> Map(member -> choice of their letter, taken before the meeting)
  const shut = new Map(); // motion -> what the last failed opening saw
  const seen = new Set(); // things already reported or said
  let date; // of the first meeting
  let round = 1; // which meeting is ahead or going on
  let open = false;
  let over = false; // no further meeting
  let invited = false;
  let reminded = false;
  let minutes = null; // of the last meeting closed
  let now = 0;
  let count = 0;
  let acts = [];

  const due = () => (round === 1 ? date : date + 14 * DAY);
  const member = (id) => {
    if (!members.has(id)) members.set(id, { id, known: false, left: false, paid: false, late: false });
    return members.get(id);
  };
  const left = (id) => members.get(id)?.left === true;
  const everybody = () => [...members.values()].filter((m) => m.known && !m.left).map((m) => m.id);
  const hasVote = (id) => {
    const m = members.get(id);
    return !!m && m.known && !m.left && m.paid && !m.late;
  };
  const motion = (id) => {
    if (!motions.has(id)) motions.set(id, { id, sent: false, state: "-", supporters: new Set(), onAgenda: false });
    return motions.get(id);
  };
  const agenda = () => [...motions.values()].filter((m) => m.onAgenda && m.state === "open").map((m) => m.id);
  const once = (what) => !seen.has(what) && !!seen.add(what);

  // ---- what we do outside

  const act = (key, op, input, then) => ({ key, op, input, ...(then ? { then } : {}) });

  /** A mail, or for a member without a mail address a letter from the office. */
  const post = (to, kind, about, data, reason) => {
    const key = `${kind}:${to}:${about ?? ""}:${reason}`;
    const m = members.get(to);
    return m?.known && !m.email
      ? act(key, "office.task", { kind: "letter", member: to, about, data: { ...data, kind } })
      : act(key, "mail.send", { to, kind, about, data });
  };
  const mail = (to, kind, about = null, data = {}, reason = "") => {
    if (!left(to)) acts.push(post(to, kind, about, data, reason));
  };
  const mailAll = (kind, about, data, reason) => {
    for (const id of everybody()) mail(id, kind, about, data, reason);
  };
  const task = (key, kind, about = null, data = {}, who = null) =>
    acts.push(act(key, "office.task", { kind, member: who, about, data }));
  const tell = (kind, about, data) => acts.push(act(`hall:${++count}`, "hall.tell", { kind, about, data }));
  const makeAgenda = (then) => {
    const ids = agenda();
    acts.push(act(`agenda:${++count}`, "documents.make", { kind: "agenda", about: null, data: { motions: ids } }, then));
  };

  // ---- motions

  function withdraw(m) {
    m.state = "withdrawn";
    if (invited && m.onAgenda) mailAll("motion-withdrawn", m.id, {}, ++count);
    if (open) m.state = "dead"; // nobody can take it over any more
    votes.delete(m.id);
    const waiting = m.waiting;
    m.waiting = undefined;
    if (waiting && m.state === "withdrawn") takeOver(m, waiting);
  }

  function takeOver(m, by) {
    if (!m.supporters.has(by) || left(by) || by === m.by) return;
    if (open || over) return;
    if (m.state === "open") return void (m.waiting = by); // reported before the withdrawal
    if (m.state !== "withdrawn") return;
    m.by = by;
    m.state = "open";
    if (invited && m.onAgenda) mailAll("motion-stands", m.id, {}, ++count);
  }

  function change(m, by, text) {
    if (by !== m.by || m.state === "withdrawn" || m.state === "dead" || m.state === "unsupported" || m.state === "late") return;
    if (text === m.text || !once(`change ${JSON.stringify([m.id, by, text])}`)) return;
    if (invited && (now > date - 15 * DAY || m.state !== "open")) return mail(m.by, "change-too-late", m.id, {}, ++count);
    m.text = text;
    // the letters on the old text are void; their writers may write again
    for (const [who] of letters.get(m.id) ?? []) mail(who, "letter-void", m.id, {}, ++count);
    letters.delete(m.id);
    if (invited) makeAgenda(everybody().map((id) => post(id, "agenda-changed", m.id, {}, ++count)));
  }

  function send(p) {
    const m = motion(p.motion);
    if (m.sent || left(p.by)) return;
    Object.assign(m, {
      sent: true, by: p.by, title: p.title, text: p.text, changesArticles: !!p.changesArticles,
      about: p.about ?? null, responsible: p.responsible,
    });
    if (over || (date !== undefined && now > date - 28 * DAY)) {
      m.state = "late";
      return mail(m.by, "motion-late", m.id);
    }
    m.state = "open";
    // what was reported before the motion itself
    for (const e of m.early ?? []) {
      if (e.type === "motion.changed") change(m, e.by, e.text);
      else if (e.type === "motion.withdrawn" && e.by === m.by) withdraw(m);
      else if (e.type === "motion.takenOver") takeOver(m, e.by);
    }
  }

  // ---- proxies

  function proxy(from, to) {
    if (left(from)) return;
    if (proxies.get(from) === to) return; // the same again
    const held = [...proxies].filter(([giver, holder]) => holder === to && giver !== from).length;
    const holder = members.get(to);
    const why =
      over || (date !== undefined && now > due() - 48 * HOUR) ? "too-late"
      : from === to || !holder?.known || holder.left ? "no-such-holder"
      : members.get(from)?.late ? "no-vote"
      : held >= 2 ? "holds-two"
      : null;
    if (why) {
      if (once(`refused ${JSON.stringify([from, to, why, round])}`))
        mail(from, "proxy-refused", null, { to, reason: why }, ++count);
      return;
    }
    proxies.set(from, to);
    for (const per of letters.values()) per.delete(from); // a proxy voids their letters, silently
    mail(from, "proxy-accepted", null, { to }, ++count);
  }

  function voidProxies() {
    for (const [from, to] of proxies) {
      if (!left(to)) continue;
      proxies.delete(from);
      mail(from, "proxy-void", null, { to }, ++count);
    }
  }

  // ---- the meeting

  const carried = (giver) =>
    !beenHere.has(giver) && proxies.has(giver) && present.has(proxies.get(giver));

  /** Who counts as there, and out of how many. */
  function attendance(motionId) {
    const voters = [...members.keys()].filter(hasVote);
    const there = voters.filter((id) => present.has(id) || carried(id) || letterCounts(id, motionId));
    return { there: there.length, voters: voters.length };
  }
  const quorum = ({ there, voters }) => round === 2 || there * 3 >= voters;

  function openVote(id) {
    const m = motions.get(id);
    if (!open || !m?.onAgenda || m.state !== "open" || votes.has(id)) return;
    const seenNow = attendance(id);
    if (!quorum(seenNow)) {
      // the same report twice says nothing new
      const what = JSON.stringify([round, seenNow]);
      if (shut.get(id) !== what) tell("no-quorum", id, {});
      shut.set(id, what);
      return;
    }
    shut.delete(id);
    votes.set(id, { n: ++count, ballots: new Map() });
  }

  /** The letter of a member on a motion counts now: it is there, the motion is open, the member has not arrived. */
  function letterCounts(who, id) {
    const m = motions.get(id);
    return !!letters.get(id)?.has(who) && !left(who) && !beenHere.has(who) &&
      !!m && m.onAgenda && m.state === "open" && m.about !== who;
  }

  /** A letter on a motion, before the meeting. A new one takes the place of the older one. */
  function letter({ member, motion: id, choice }) {
    if (!["yes", "no", "abstain"].includes(choice) || left(member)) return;
    if (letters.get(id)?.get(member) === choice) return; // reported twice
    const m = motions.get(id);
    const why =
      !invited ? "too-early"
      : over || now > due() - 48 * HOUR ? "too-late"
      : !m?.onAgenda || m.state !== "open" ? "not-on-agenda"
      : members.get(member)?.late ? "joined-late"
      : m.about === member ? "about-member"
      : proxies.has(member) ? "proxy-stands"
      : null;
    if (why) {
      if (once(`letter-refused ${JSON.stringify([member, id, choice, why, round])}`))
        mail(member, "letter-refused", id, { reason: why }, ++count);
      return;
    }
    if (!letters.has(id)) letters.set(id, new Map());
    letters.get(id).set(member, choice);
    mail(member, "letter-accepted", id, { choice }, ++count);
  }

  function ballot({ motion: id, by, for: whom, choice }) {
    if (!["yes", "no", "abstain"].includes(choice)) return;
    const vote = votes.get(id);
    const cast = vote?.ballots.get(whom);
    if (cast && cast.by === by && cast.choice === choice) return; // reported twice
    const refused =
      !vote || !present.has(by) ||
      (by !== whom && !(proxies.get(whom) === by && !beenHere.has(whom))) ||
      !hasVote(whom) || cast || motions.get(id).about === whom || letterCounts(whom, id);
    if (refused) {
      if (once(`ballot ${JSON.stringify([id, vote?.n, by, whom, choice, round, open])}`))
        tell("ballot-refused", id, { by, for: whom });
      return;
    }
    vote.ballots.set(whom, { by, choice });
  }

  function closeVote(id) {
    const vote = votes.get(id);
    if (!vote) return;
    votes.delete(id);
    if (!quorum(attendance(id))) return tell("no-quorum", id, {});
    const m = motions.get(id);
    const data = { yes: 0, no: 0, abstain: 0 };
    for (const { choice } of vote.ballots.values()) data[choice]++;
    // the letters count, for every member with a vote, unless their vote was cast in the room
    for (const who of members.keys())
      if (hasVote(who) && !vote.ballots.has(who) && letterCounts(who, id)) data[letters.get(id).get(who)]++;
    data.passed = m.changesArticles
      ? data.yes > 0 && data.yes * 4 >= (data.yes + data.no) * 3
      : data.yes > data.no;
    m.state = data.passed ? "passed" : "rejected";
    m.decidedIn = round;
    acts.push(act(`result:${id}`, "documents.make", { kind: "result", about: id, data },
      [act(`result-told:${id}`, "hall.tell", { kind: "result", about: id, data })]));
    if (data.passed) lookFor(m);
  }

  function openMeeting() {
    // a repeat of the first opening must not open the second meeting
    if (open || over || date === undefined || now < due() - DAY) return;
    open = true;
    for (const m of motions.values()) {
      m.waiting = undefined;
      if (m.state === "withdrawn") m.state = "dead";
    }
  }

  function closeMeeting() {
    if (!open) return;
    open = false;
    votes.clear();
    shut.clear();
    present.clear();
    beenHere.clear();
    const results = [...motions.values()]
      .filter((m) => m.decidedIn === round)
      .map((m) => ({ motion: m.id, passed: m.state === "passed" }));
    const remaining = agenda();
    // From now the minutes of this meeting are the ones that can be corrected and signed.
    minutes = { round, results, corrections: [], signed: false };
    askToSign();
    if (round === 1 && remaining.length) {
      round = 2;
      mailAll("second-invitation", null, { motions: remaining, date: due() }, "2");
      voidProxies(); // holders who left during the meeting
    } else {
      over = true;
      for (const id of remaining) motions.get(id).state = "dead";
    }
  }

  // ---- afterwards

  function askToSign() {
    const version = `${minutes.round}:${minutes.corrections.length}`;
    const data = { results: minutes.results, ...(minutes.corrections.length ? { corrections: minutes.corrections } : {}) };
    minutes.askAt = now + 14 * DAY;
    acts.push(act(`minutes:${version}`, "documents.make", { kind: "minutes", about: null, data },
      [act(`sign:${version}`, "office.task", { kind: "sign-minutes", member: null, about: null, data: {} })]));
  }

  const taskOf = (id) => {
    if (!tasks.has(id)) tasks.set(id, {});
    return tasks.get(id);
  };
  /** The responsible person of a motion that passed has left before doing it. */
  function lookFor(m) {
    const t = taskOf(m.id);
    if (!left(m.responsible) || t.done || t.looking) return;
    t.looking = true;
    t.due = undefined;
    task(`find:${m.id}`, "find-responsible", m.id);
  }

  function sign() {
    if (!minutes || minutes.signed) return;
    minutes.signed = true;
    mailAll("minutes", null, { results: minutes.results }, minutes.round);
    for (const { motion: id, passed } of minutes.results) {
      const m = motions.get(id);
      if (!passed || !m.responsible || left(m.responsible)) continue;
      mail(m.responsible, "your-task", id);
      const t = taskOf(id);
      if (!t.done) t.due = now + 60 * DAY;
    }
  }

  // ---- members

  function join(p) {
    const m = member(p.member);
    if (m.known || m.left) return;
    Object.assign(m, { known: true, name: p.name, email: p.email, late: invited });
    if (!invited || over) return;
    if (round === 1) mail(m.id, "invitation", null, { motions: agenda(), date });
    else mail(m.id, "second-invitation", null, { motions: agenda(), date: due() }, "2");
  }

  function leave(id) {
    const m = member(id);
    if (m.left) return;
    m.left = true;
    acts.push({ key: `gone:${id}`, gone: id });
    present.delete(id);
    proxies.delete(id);
    for (const v of votes.values()) v.ballots.delete(id); // who has left has no vote
    if (!open && !over) voidProxies();
    for (const x of motions.values()) {
      if (x.state === "open" && x.by === id && !over) withdraw(x);
      if (x.state === "passed" && x.responsible === id) lookFor(x);
    }
  }

  // ---- events

  const on = {
    "member.joined": join,
    "member.left": (p) => leave(p.member),
    "fee.paid": (p) => void (member(p.member).paid = true),
    "mail.returned": (p) => {
      if (!left(p.member)) task(`telephone:${p.member}`, "telephone", null, {}, p.member);
    },
    "meeting.called": (p) => void (date ??= p.date),
    "motion.sent": send,
    "motion.supported": (p) => {
      if (!left(p.by)) motion(p.motion).supporters.add(p.by);
    },
    "motion.changed": (p) => early("motion.changed", p, (m) => change(m, p.by, p.text)),
    "motion.withdrawn": (p) =>
      early("motion.withdrawn", p, (m) => {
        if (p.by === m.by && m.state === "open" && !open && !over) withdraw(m);
      }),
    "motion.takenOver": (p) => early("motion.takenOver", p, (m) => takeOver(m, p.by)),
    "attendance.said": (p) => void (member(p.member).said = !!p.coming),
    "proxy.given": (p) => proxy(p.from, p.to),
    "proxy.takenBack": (p) => {
      if (!open) proxies.delete(p.from);
    },
    "meeting.opened": openMeeting,
    "member.arrived": (p) => {
      // people arrive on the day; a late report of the last meeting is not an arrival at the next
      if (over || date === undefined || now < due() - DAY || left(p.member)) return;
      present.add(p.member);
      beenHere.add(p.member);
    },
    "member.wentHome": (p) => void present.delete(p.member),
    "vote.opened": (p) => openVote(p.motion),
    "ballot.cast": ballot,
    "vote.closed": (p) => closeVote(p.motion),
    "meeting.closed": closeMeeting,
    "minutes.corrected": (p) => {
      if (!minutes || minutes.signed || minutes.corrections.includes(p.text)) return;
      minutes.corrections.push(p.text);
      askToSign();
    },
    "minutes.signed": sign,
    "task.done": (p) => {
      if (motions.get(p.motion)?.state !== "passed") return;
      const t = taskOf(p.motion);
      t.done = true;
      t.due = undefined;
    },
    "letter.vote": letter,
  };

  function early(type, p, apply) {
    const m = motion(p.motion);
    if (m.sent) apply(m);
    else (m.early ??= []).push({ type, ...p });
  }

  // ---- the clock

  function invite() {
    invited = true;
    for (const m of motions.values()) {
      if (!m.sent) continue;
      if (m.state === "withdrawn") m.state = "dead";
      if (m.state !== "open") continue;
      const support = [...m.supporters].filter((id) => id !== m.by && !left(id)).length;
      if (support >= 2) m.onAgenda = true;
      else {
        m.state = "unsupported";
        mail(m.by, "motion-unsupported", m.id);
      }
    }
    const data = { motions: agenda(), date };
    makeAgenda(everybody().map((id) => post(id, "invitation", null, data, "")));
  }

  function remind() {
    reminded = true;
    if (round !== 1 || open || over || now >= date) return;
    for (const id of everybody()) {
      if (hasVote(id) && members.get(id).said === undefined && !proxies.has(id)) mail(id, "reminder");
    }
  }

  function timers() {
    const list = [];
    if (date !== undefined && !invited) list.push([date - 21 * DAY, invite]);
    if (date !== undefined && invited && !reminded) list.push([date - 7 * DAY, remind]);
    if (minutes && !minutes.signed)
      list.push([minutes.askAt, () => {
        minutes.askAt = now + 14 * DAY;
        task(`sign-again:${++count}`, "sign-minutes");
      }]);
    for (const [id, t] of tasks)
      if (t.due !== undefined)
        list.push([t.due, () => {
          t.due = undefined;
          mail(motions.get(id).responsible, "task-overdue", id);
        }]);
    return list.sort((a, b) => a[0] - b[0]);
  }

  return {
    nextDue: () => timers()[0]?.[0],
    /** Everything that falls due up to `time`. */
    clock(time) {
      now = Math.max(now, time);
      for (let next = timers()[0]; next && next[0] <= now; next = timers()[0]) next[1]();
    },
    hear(event) {
      on[event.type](event.payload);
      // a date just learnt may make something due at once
      this.clock(event.at);
    },
    take() {
      const out = acts;
      acts = [];
      return out;
    },
  };
}
