// The general assembly of Tarn Hollow Community Energy.
//
// How it works: replay() goes through all facts in the order they were heard, with the deadlines in between,
// and collects what has to be done. It only reads facts, so the same facts always give the same answer:
// what was decided at some moment stays decided, whatever is heard later.
// Judgements (late? too late? has a vote?) go by the time a thing was heard.

const HOUR = 36e5;
const DAY = 24 * HOUR;

function replay(facts, now) {
  const members = new Map();
  const motions = new Map();
  const proxies = new Map(); // giver -> holder
  const letters = new Map(); // motion -> (member -> choice)
  const letterCount = new Map(); // member and motion -> letters accepted
  const items = []; // everything that was ever due
  const ids = new Set();
  const done = new Set(); // ids of acts that were made
  const timers = []; // { at, run }

  let meeting = null; // { date }
  let phase = "first"; // first | second | over
  let open = false;
  let invited = false;
  let room = new Set();
  let came = new Set(); // arrived today: their proxy sleeps
  let votes = new Map(); // motion -> open vote
  let attempts = 0;
  let moves = 0; // comings and goings
  let minutes = null; // of the last closed meeting

  const member = (id) => {
    if (!members.has(id))
      members.set(id, { id, joined: false, email: null, paid: false, left: false, late: false, coming: undefined, accepted: 0 });
    return members.get(id);
  };
  const motion = (id) => {
    if (!motions.has(id))
      motions.set(id, { id, sent: false, supporters: new Set(), takers: new Set(), waiting: [], wantsToTake: new Set(), texts: new Set() });
    return motions.get(id);
  };
  const gone = (id) => members.get(id)?.left === true;
  const current = () => [...members.values()].filter((p) => p.joined && !p.left);
  const hasVote = (id) => {
    const p = members.get(id);
    return Boolean(p && p.joined && !p.left && p.paid && !p.late);
  };
  const due = () => meeting.date + (phase === "second" ? 14 * DAY : 0);

  // ---- what is due

  function add(item) {
    if (ids.has(item.id)) return;
    ids.add(item.id);
    items.push(item);
  }
  // A mail, or a letter from the office for a member without an address. Held until we know the member.
  function mail(id, to, kind, { about = null, data = {}, after, still } = {}) {
    if (to === undefined || to === null || gone(to)) return;
    add({ id, to, after, still, mail: { kind, about, data } });
  }
  const mailAll = (id, kind, opts) => current().forEach((p) => mail(`${id}:${p.id}`, p.id, kind, opts));
  const task = (id, kind, who, about, data = {}, more = {}) =>
    add({ id, call: "office.task", input: { kind, member: who, about, data }, ...more });
  const tell = (id, kind, about, data = {}) => add({ id, call: "hall.tell", input: { kind, about, data } });
  const make = (id, kind, about, data) => add({ id, call: "documents.make", input: { kind, about, data } });

  // ---- motions

  const onTable = (m) => m.sent && !m.late && !m.leftOut && !m.dead && !m.decided;
  const agenda = () => [...motions.values()].filter((m) => onTable(m) && !m.withdrawn).map((m) => m.id);

  function judgeLate(m) {
    if (!meeting || !m.sent || m.late !== undefined) return;
    m.late = m.sentAt > meeting.date - 28 * DAY;
    if (m.late) mail(`late:${m.id}`, m.maker, "motion-late", { about: m.id });
  }

  function withdraw(m, n) {
    if (!onTable(m) || m.withdrawn) return;
    m.withdrawn = true;
    votes.delete(m.id);
    if (invited && phase !== "over") {
      mailAll(`withdrawn:${m.id}:${n}`, "motion-withdrawn", { about: m.id });
    }
    tryTakeOver(m, n);
  }

  // A take-over heard before the withdrawal (or before the support) waits for it.
  function tryTakeOver(m, n) {
    if (!onTable(m) || !m.withdrawn || open || phase === "over") return;
    const who = [...m.wantsToTake].find((w) => w !== m.maker && m.supporters.has(w) && !m.takers.has(w) && !gone(w));
    if (who === undefined) return;
    m.wantsToTake.delete(who);
    m.takers.add(who);
    m.maker = who;
    m.withdrawn = false;
    if (invited) mailAll(`stands:${m.id}:${n}`, "motion-stands", { about: m.id });
  }

  function changeText(m, by, text, at, n) {
    if (!onTable(m) && !m.decided && !m.dead) return;
    if (m.maker !== by || m.withdrawn || text === m.text) return;
    const tooLate = invited && (!onTable(m) || at > meeting.date - 15 * DAY);
    if (tooLate) {
      // a text we had before is an old report, not a new wish
      if (!m.texts.has(text)) mail(`toolate:${m.id}:${JSON.stringify(text)}`, by, "change-too-late", { about: m.id });
      return;
    }
    m.text = text;
    m.texts.add(text);
    if (!invited) return;
    for (const who of letters.get(m.id)?.keys() ?? [])
      mail(`letter-void:${m.id}:${who}:${n}`, who, "letter-void", { about: m.id });
    letters.delete(m.id);
    const doc = `agenda:${n}`;
    make(doc, "agenda", null, { motions: agenda() });
    mailAll(`changed:${m.id}:${n}`, "agenda-changed", { about: m.id, after: doc });
  }

  // ---- deadlines

  function sendInvitation() {
    for (const m of motions.values()) {
      judgeLate(m);
      if (!m.sent || m.late) continue;
      const support = [...m.supporters].filter((s) => s !== m.maker && !gone(s));
      if (support.length < 2) {
        m.leftOut = true;
        if (!m.withdrawn) mail(`unsupported:${m.id}`, m.maker, "motion-unsupported", { about: m.id });
      }
    }
    invited = true;
    make("agenda:invitation", "agenda", null, { motions: agenda() });
    mailAll("invitation", "invitation", { after: "agenda:invitation" });
  }

  function sendReminders() {
    if (open || phase !== "first") return;
    for (const p of current())
      if (hasVote(p.id) && p.coming === undefined && !proxies.has(p.id)) mail(`reminder:${p.id}`, p.id, "reminder");
  }

  // ---- proxies

  function giveProxy(from, to, at, n) {
    const giver = member(from);
    if (giver.left || proxies.get(from) === to) return;
    const held = [...proxies].filter(([f, t]) => t === to && f !== from).length;
    let reason = null;
    if (phase === "over" || (meeting && (at > due() - 48 * HOUR || open))) reason = "late";
    else if (from === to) reason = "self";
    else if (gone(to)) reason = "gone";
    else if (giver.late) reason = "no-vote";
    else if (held >= 2) reason = "full";
    if (reason) {
      mail(`refused:${from}:${to}:${reason}:${phase}:${giver.accepted}`, from, "proxy-refused");
      return;
    }
    proxies.set(from, to);
    for (const onMotion of letters.values()) onMotion.delete(from);
    giver.accepted++;
    mail(`accepted:${from}:${n}`, from, "proxy-accepted");
  }

  function voidProxy(from, holder, n) {
    proxies.delete(from);
    mail(`void:${from}:${holder}:${n}`, from, "proxy-void");
  }

  // ---- votes by letter

  function takeLetter({ member: from, motion: id, choice }, at, n) {
    if (!["yes", "no", "abstain"].includes(choice) || gone(from)) return;
    if (letters.get(id)?.get(from) === choice) return; // reported twice
    const writer = member(from);
    const m = motions.get(id);
    const key = JSON.stringify([from, id]);
    let reason = null;
    if (!invited) reason = "early";
    else if (phase === "over" || at > due() - 48 * HOUR) reason = "late";
    else if (!m || !onTable(m) || m.withdrawn) reason = "not-on-agenda";
    // somebody we have not heard of by now will count as joined after the invitation
    else if (writer.late || !writer.joined) reason = "no-vote";
    else if (m.about === from) reason = "about";
    else if (proxies.has(from)) reason = "proxy";
    if (reason) {
      const same = JSON.stringify([from, id, choice, reason, phase, letterCount.get(key) ?? 0]);
      mail(`letter-refused:${same}`, from, "letter-refused", { about: id });
      return;
    }
    if (!letters.has(id)) letters.set(id, new Map());
    letters.get(id).set(from, choice);
    letterCount.set(key, (letterCount.get(key) ?? 0) + 1);
    mail(`letter-accepted:${from}:${n}`, from, "letter-accepted", { about: id });
  }

  // The letters that count now. One sleeps from the moment its writer arrives, for that day.
  const byLetter = (id) => [...(letters.get(id) ?? [])].filter(([who]) => hasVote(who) && !came.has(who));

  // ---- the meeting

  function present(id) {
    const there = new Set([...room].filter(hasVote));
    for (const [from, to] of proxies) if (room.has(to) && !came.has(from) && hasVote(from)) there.add(from);
    for (const [who] of byLetter(id)) there.add(who);
    return there;
  }
  function quorum(id) {
    if (phase !== "first") return true;
    const all = current().filter((p) => hasVote(p.id)).length;
    return present(id).size * 3 >= all;
  }

  function openVote(id) {
    const m = motions.get(id);
    if (!open || !m || !onTable(m) || m.withdrawn || votes.has(id)) return;
    if (!quorum(id)) {
      // the same report again, with nobody come or gone, is not told twice
      tell(`noquorum:open:${id}:${moves}:${present(id).size}:${current().filter((p) => hasVote(p.id)).length}`, "no-quorum", id);
      return;
    }
    votes.set(id, { n: ++attempts, ballots: new Map() });
  }

  function cast({ motion: id, by, for: whom, choice }) {
    if (!["yes", "no", "abstain"].includes(choice)) return;
    const vote = votes.get(id);
    const m = motions.get(id);
    const before = vote?.ballots.get(whom);
    if (before && before.by === by && before.choice === choice) return; // reported twice
    if (!vote && m?.counted?.some((b) => b.for === whom && b.by === by && b.choice === choice)) return;
    const refused =
      !vote ||
      !room.has(by) ||
      (by !== whom && (proxies.get(whom) !== by || came.has(whom))) ||
      !hasVote(whom) ||
      byLetter(id).some(([who]) => who === whom) ||
      before ||
      m.about === whom;
    if (refused) {
      tell(`ballot:${id}:${vote ? vote.n : `shut${attempts}`}:${by}:${whom}`, "ballot-refused", id, { by, for: whom });
      return;
    }
    vote.ballots.set(whom, { by, choice });
  }

  function closeVote(id, n) {
    const vote = votes.get(id);
    if (!vote) return;
    votes.delete(id);
    const m = motions.get(id);
    const ballots = [...vote.ballots].filter(([w]) => !gone(w)).map(([w, b]) => ({ for: w, ...b }));
    m.counted = [...(m.counted ?? []), ...ballots];
    if (!quorum(id)) {
      tell(`noquorum:close:${n}`, "no-quorum", id);
      return;
    }
    const all = [...ballots, ...byLetter(id).map(([who, choice]) => ({ for: who, choice }))];
    const count = (c) => all.filter((b) => b.choice === c).length;
    const yes = count("yes");
    const no = count("no");
    const passed = m.changesArticles ? yes + no > 0 && 4 * yes >= 3 * (yes + no) : yes > no;
    const data = { yes, no, abstain: count("abstain"), passed };
    m.decided = { passed, phase };
    make(`result:${id}`, "result", id, data);
    tell(`told:${id}`, "result", id, data);
    if (passed) findResponsible(m);
  }

  function findResponsible(m) {
    if (!m.decided?.passed || m.done || !gone(m.responsible)) return;
    task(`find:${m.id}`, "find-responsible", null, m.id, {}, { still: () => !m.done });
  }

  function closeMeeting() {
    const which = phase;
    open = false;
    // withdrawn while the meeting sat (its maker left): nobody can take it over any more
    for (const m of motions.values()) if (m.withdrawn) m.dead = true;
    votes = new Map();
    room = new Set();
    came = new Set();
    const results = [...motions.values()]
      .filter((m) => m.decided?.phase === which)
      .map((m) => ({ motion: m.id, passed: m.decided.passed }));
    minutes = { which, results, version: 0, corrections: [], signed: false, asks: 0 };
    writeMinutes();

    const left = agenda();
    phase = which === "first" && left.length ? "second" : "over";
    if (phase !== "second") return;
    mailAll("second", "second-invitation", { data: { motions: left } });
    for (const [from, to] of [...proxies]) if (gone(to)) voidProxy(from, to, "second");
  }

  // ---- minutes

  function writeMinutes() {
    const { which, version, results, corrections } = minutes;
    const data = corrections.length ? { results, corrections: [...corrections] } : { results };
    make(`minutes:${which}:${version}`, "minutes", null, data);
    askToSign();
  }

  function askToSign() {
    const these = minutes;
    const { which, version } = these;
    const id = `sign:${which}:${version}:${++these.asks}`;
    these.asking = id;
    task(id, "sign-minutes", null, null, {}, {
      after: `minutes:${which}:${version}`,
      still: () => minutes === these && !these.signed && these.asking === id,
    });
  }

  function asked(id, at) {
    const these = minutes;
    if (!these || these.asking !== id) return;
    timers.push({
      at: at + 14 * DAY,
      run: () => {
        if (minutes === these && !these.signed && these.asking === id) askToSign();
      },
    });
  }

  function sign(at) {
    if (!minutes || minutes.signed) return;
    minutes.signed = true;
    const { which } = minutes;
    mailAll(`signed:${which}`, "minutes");
    for (const m of motions.values()) {
      if (m.decided?.phase !== which || !m.decided.passed) continue;
      const who = m.responsible;
      if (who === undefined || who === null || gone(who)) continue;
      mail(`yourtask:${m.id}`, who, "your-task", { about: m.id });
      timers.push({
        at: at + 60 * DAY,
        run: () => {
          if (!m.done) mail(`overdue:${m.id}`, who, "task-overdue", { about: m.id, still: () => !m.done });
        },
      });
    }
  }

  // ---- events

  const on = {
    "member.joined"({ member: id, email }) {
      const p = member(id);
      if (p.joined || p.left) return;
      p.joined = true;
      p.email = email || null;
      if (!invited) return;
      p.late = true;
      if (phase === "first") mail(`invitation:${id}`, id, "invitation", { after: "agenda:invitation" });
      else if (phase === "second") mail(`second:${id}`, id, "second-invitation", { data: { motions: agenda() } });
    },
    "member.left"({ member: id }, { n }) {
      const p = member(id);
      if (p.left) return;
      p.left = true;
      room.delete(id);
      proxies.delete(id);
      for (const [from, to] of [...proxies]) if (to === id && !open && phase !== "over") voidProxy(from, to, n);
      for (const m of motions.values()) {
        if (m.sent && m.maker === id) withdraw(m, n);
        if (m.responsible === id) findResponsible(m);
      }
    },
    "fee.paid"({ member: id }) {
      member(id).paid = true;
    },
    "meeting.called"({ date }, { at }) {
      if (meeting || !Number.isFinite(date)) return;
      meeting = { date };
      motions.forEach(judgeLate);
      timers.push({ at: Math.max(at, date - 21 * DAY), run: sendInvitation });
      timers.push({ at: Math.max(at, date - 7 * DAY), run: sendReminders });
    },
    "motion.sent"(p, { at, n }) {
      const m = motion(p.motion);
      if (m.sent) return;
      Object.assign(m, {
        sent: true,
        sentAt: at,
        maker: p.by,
        text: p.text,
        changesArticles: Boolean(p.changesArticles),
        about: p.about,
        responsible: p.responsible,
      });
      m.texts.add(p.text);
      judgeLate(m);
      // what was heard about it before it came
      for (const w of m.waiting.splice(0)) w(n);
      if (gone(m.maker)) withdraw(m, n);
    },
    "motion.supported"({ motion: id, by }, { n }) {
      if (gone(by)) return;
      const m = motion(id);
      m.supporters.add(by);
      tryTakeOver(m, n);
    },
    "motion.changed"({ motion: id, by, text }, { at, n }) {
      const m = motion(id);
      if (!m.sent) m.waiting.push((later) => changeText(m, by, text, at, later));
      else changeText(m, by, text, at, n);
    },
    "motion.withdrawn"({ motion: id, by }, { n }) {
      const m = motion(id);
      const act = (k) => {
        if (m.maker === by && !open) withdraw(m, k); // until the meeting opens
      };
      if (!m.sent) m.waiting.push(act);
      else act(n);
    },
    "motion.takenOver"({ motion: id, by }, { n }) {
      const m = motion(id);
      if (gone(by) || m.takers.has(by) || open) return;
      m.wantsToTake.add(by);
      tryTakeOver(m, n);
    },
    "mail.returned"({ member: id }) {
      if (!gone(id)) task(`telephone:${id}`, "telephone", id, null, {}, { still: () => !gone(id) });
    },
    "attendance.said"({ member: id, coming }) {
      member(id).coming = Boolean(coming);
    },
    "proxy.given"({ from, to }, { at, n }) {
      giveProxy(from, to, at, n);
    },
    "proxy.takenBack"({ from }) {
      if (!open) proxies.delete(from);
    },
    "meeting.opened"(_, { at }) {
      // a report long before the day is an old one
      if (open || !meeting || phase === "over" || at < due() - DAY) return;
      open = true;
      for (const m of motions.values()) if (m.withdrawn) m.dead = true;
    },
    "member.arrived"({ member: id }, { at }) {
      if (!meeting || phase === "over" || at < due() - DAY || gone(id)) return;
      if (!room.has(id)) moves++;
      room.add(id);
      came.add(id);
    },
    "member.wentHome"({ member: id }) {
      if (room.delete(id)) moves++;
    },
    "vote.opened"({ motion: id }) {
      openVote(id);
    },
    "letter.vote"(p, { at, n }) {
      takeLetter(p, at, n);
    },
    "ballot.cast"(p) {
      cast(p);
    },
    "vote.closed"({ motion: id }, { n }) {
      closeVote(id, n);
    },
    "meeting.closed"() {
      if (open) closeMeeting();
    },
    "minutes.corrected"({ text }) {
      if (!minutes || minutes.signed || minutes.corrections.includes(text)) return;
      minutes.corrections.push(text);
      minutes.version++;
      writeMinutes();
    },
    "minutes.signed"(_, { at }) {
      sign(at);
    },
    "task.done"({ motion: id }) {
      motion(id).done = true;
    },
  };

  // Runs the deadlines up to `until`, the earliest first.
  function pass(until) {
    for (;;) {
      let first = -1;
      for (let i = 0; i < timers.length; i++)
        if (timers[i].at <= until && (first < 0 || timers[i].at < timers[first].at)) first = i;
      if (first < 0) return;
      timers.splice(first, 1)[0].run();
    }
  }

  for (const f of facts) {
    pass(f.at);
    if (f.type.startsWith("did:")) {
      done.add(f.payload.id);
      if (f.payload.id.startsWith("sign:")) asked(f.payload.id, f.at);
    } else if (Object.hasOwn(on, f.type)) on[f.type](f.payload ?? {}, f);
  }
  pass(now);

  return { items, done, members, timers };
}

export const rules = [
  function assembly(facts, now) {
    const { items, done, members, timers } = replay(facts, now);
    const out = [];
    for (const item of items) {
      if (done.has(item.id) || (item.after && !done.has(item.after)) || (item.still && !item.still())) continue;
      if (!item.mail) {
        out.push({ id: item.id, call: item.call, input: item.input });
        continue;
      }
      const p = members.get(item.to);
      if (!p?.joined || p.left) continue;
      const { kind, about, data } = item.mail;
      out.push(
        p.email
          ? { id: item.id, call: "mail.send", input: { to: p.id, kind, about, data } }
          : { id: item.id, call: "office.task", input: { kind: "letter", member: p.id, about, data: { ...data, kind } } },
      );
    }
    // The deadlines to come, so that the host wakes. When one is reached it is no longer in this list.
    for (const t of timers)
      out.push({ id: `wake:${t.at}`, at: t.at, state: { type: "woke", payload: {} } });
    return out;
  },
];
