// The general assembly of Tarn Hollow Community Energy (see source.md).
//
// How it stays right when things go wrong:
// - All that is known is ONE row. An event is applied to it in memory and written once, together
//   with the calls it asks for (`out`). So a stop leaves the event wholly applied or not at all.
// - Calls are made only after that write, each with a key that names its reason.
// - Every event first does what has fallen due (invitation, reminder, ...), so a late timer
//   never lets an event overtake a deadline.

const HOUR = 36e5;
const DAY = 24 * HOUR;

const fresh = () => ({
  meeting: null, // { id, date }
  phase: "before", // before, open1, between, open2, done
  invited: false,
  reminded: false,
  members: {}, // id -> { joined, left, paid, email, late, telephoned }
  said: {},
  motions: {},
  proxies: {}, // giver -> { to, seq, void }
  parked: [], // proxies naming somebody we have not heard of yet
  room: {}, // who arrived today -> { in, at }
  roomV: 0,
  minutes: {}, // 1 or 2 -> { results, corrections, askedAt, asks, signed }
  closed: 0, // meetings closed
  seq: 0,
  seen: {}, // event ids applied
  sent: {}, // keys ever queued
  out: [], // calls still to be made
});

// ---------- who is who ----------

const person = (s, id) => (s.members[id] ??= { joined: false, left: false, paid: false });
const isMember = (s, id) => !!(s.members[id]?.joined && !s.members[id].left);
const hasLeft = (s, id) => !!s.members[id]?.left;
const hasVote = (s, id) => isMember(s, id) && s.members[id].paid && !s.members[id].late;
const everybody = (s) => Object.keys(s.members).filter((id) => isMember(s, id));

const meetingNo = (s) => (s.phase === "before" || s.phase === "open1" ? 1 : 2);
const isOpen = (s) => s.phase === "open1" || s.phase === "open2";
const notOpenYet = (s) => s.phase === "before" || s.phase === "between";
const meetingDate = (s) => (s.meeting ? s.meeting.date + (meetingNo(s) - 1) * 14 * DAY : null);

// ---------- what we send ----------

function queue(s, reason, entry) {
  // each operation has its own keys: the result document and telling the hall are two acts
  const key = entry.op ? `${entry.op}:${reason}` : reason;
  if (s.sent[key]) return;
  s.sent[key] = true;
  s.out.push({ key, ...entry });
}

const mail = (s, to, kind, reason, about = null, data = {}) => {
  if (to == null || hasLeft(s, to)) return;
  queue(s, `mail:${kind}:${reason}:${to}`, { mail: { to, kind, about, data } });
};
const mailAll = (s, kind, reason, about = null, data = {}) => {
  for (const id of everybody(s)) mail(s, id, kind, reason, about, data);
};
const task = (s, key, kind, member = null, about = null, data = {}) =>
  queue(s, key, { op: "office.task", input: { kind, member, about, data } });
const tell = (s, key, kind, about, data = {}) =>
  queue(s, key, { op: "hall.tell", input: { kind, about, data } });
const makeDocument = (s, key, kind, about, data) =>
  queue(s, key, { op: "documents.make", input: { kind, about, data } });

// ---------- motions ----------

const motion = (s, id) =>
  (s.motions[id] ??= {
    status: "unsent", // unsent, live, withdrawn, out, dead, decided
    supporters: {},
    early: [], // changes and withdrawals that came before the motion itself
    claims: [], // take-overs that came before the withdrawal
    withdrawals: 0,
    version: 0,
    done: false,
  });

const supporters = (s, m) => Object.keys(m.supporters).filter((id) => id !== m.by && isMember(s, id));
const standing = (s) => Object.keys(s.motions).filter((id) => s.motions[id].status === "live");

function lateMotion(s, id, m) {
  m.status = "out";
  mail(s, m.by, "motion-late", id, id);
}

function withdraw(s, id, m) {
  m.status = "withdrawn";
  m.vote = null;
  m.withdrawals++;
  if (s.invited) mailAll(s, "motion-withdrawn", `${id}:${m.withdrawals}`, id);
  if (isOpen(s)) m.status = "dead";
  const claims = m.claims;
  m.claims = [];
  for (const by of claims) takeOver(s, id, m, by);
}

function takeOver(s, id, m, by) {
  if (!notOpenYet(s)) return;
  if (m.status === "live" || m.status === "unsent") {
    // perhaps the report of the withdrawal is still on its way
    // (before the motion itself is here, its support cannot be judged yet)
    const may = m.status === "unsent" || (by !== m.by && m.supporters[by]);
    if (!m.withdrawals && may && !m.claims.includes(by)) m.claims.push(by);
    return;
  }
  if (m.status !== "withdrawn" || by === m.by || !m.supporters[by] || !isMember(s, by)) return;
  m.by = by;
  m.status = "live";
  if (s.invited) mailAll(s, "motion-stands", `${id}:${m.withdrawals}`, id);
}

function changeText(s, id, m, by, text, at) {
  if (by !== m.by || (m.status !== "live" && m.status !== "decided")) return;
  // only the text that stands now is "nothing new": the maker may go back to an earlier wording
  if (text === m.text) return;
  const inTime = s.phase === "before" && m.status === "live" &&
    (!s.invited || at <= s.meeting.date - 15 * DAY);
  if (!inTime) {
    mail(s, by, "change-too-late", `${id}:${text}`, id);
    return;
  }
  m.text = text;
  m.version++;
  if (s.invited) {
    makeDocument(s, `agenda:${id}:${m.version}`, "agenda", null, { motions: standing(s) });
    mailAll(s, "agenda-changed", `${id}:${m.version}`, id);
  }
}

function findResponsible(s, id) {
  task(s, `find:${id}`, "find-responsible", null, id);
}

// ---------- proxies ----------

function giveProxy(s, { from, to, at, seq }) {
  if (hasLeft(s, from)) return;
  if (!s.members[from]?.joined || (!s.members[to]?.joined && !hasLeft(s, to))) {
    s.parked.push({ from, to, at, seq });
    return;
  }
  const old = s.proxies[from];
  if (old && old.seq > seq) return;
  if (old && old.to === to && !old.void) {
    delete old.takenBack; // given again to the same holder
    return;
  }
  const held = Object.entries(s.proxies).filter(([g, p]) => g !== from && p.to === to && !p.void).length;
  const date = meetingDate(s);
  const why =
    from === to ? "self"
    : !isMember(s, to) ? "holder"
    : s.members[from].late ? "no-vote"
    : s.phase === "done" || (date !== null && at > date - 48 * HOUR) ? "late"
    : held >= 2 ? "full"
    : null;
  if (why) {
    mail(s, from, "proxy-refused", `${to}:${why}:${meetingNo(s)}`);
    return;
  }
  s.proxies[from] = { to, seq };
  mail(s, from, "proxy-accepted", `${to}:${seq}`);
}

function retryParked(s) {
  const waiting = s.parked;
  s.parked = [];
  for (const proxy of waiting) giveProxy(s, proxy);
}

function voidProxy(s, giver) {
  mail(s, giver, "proxy-void", `${s.proxies[giver].to}:${s.proxies[giver].seq}`);
  delete s.proxies[giver];
}

// ---------- the meeting ----------

const inRoom = (s, id) => isMember(s, id) && !!s.room[id]?.in;
// a proxy sleeps from the moment its giver has arrived
const usable = (s, giver, holder) => {
  const p = s.proxies[giver];
  return !!p && !p.void && p.to === holder && !s.room[giver];
};

function quorum(s) {
  if (s.phase === "open2") return true;
  const voters = everybody(s).filter((id) => hasVote(s, id));
  const there = voters.filter(
    (id) => inRoom(s, id) || (s.proxies[id] && usable(s, id, s.proxies[id].to) && inRoom(s, s.proxies[id].to)),
  );
  return voters.length > 0 && there.length * 3 >= voters.length;
}

function openVote(s, id) {
  const m = s.motions[id];
  if (!isOpen(s) || m?.status !== "live" || m.vote) return;
  if (!quorum(s)) {
    tell(s, `noq-open:${id}:${meetingNo(s)}:${s.roomV}`, "no-quorum", id);
    return;
  }
  m.votes = (m.votes ?? 0) + 1;
  m.vote = { ballots: {} };
}

function cast(s, { motion: id, by, for: whom, choice }) {
  if (!["yes", "no", "abstain"].includes(choice)) return;
  const m = s.motions[id];
  const vote = m?.vote;
  const before = (vote ?? m?.lastVote)?.ballots[whom];
  if (before && before.by === by && before.choice === choice) return; // the same report again
  const why =
    !vote || !isOpen(s) ? "closed"
    : !inRoom(s, by) ? "absent"
    : by !== whom && !usable(s, whom, by) ? "no-proxy"
    : !hasVote(s, whom) ? "no-vote"
    : m.about === whom ? "about"
    : before ? "twice"
    : null;
  if (why) {
    tell(s, `refused:${id}:${m?.votes ?? 0}:${meetingNo(s)}:${by}:${whom}:${choice}:${why}`,
      "ballot-refused", id, { by, for: whom });
    return;
  }
  vote.ballots[whom] = { by, choice };
}

function closeVote(s, id) {
  const m = s.motions[id];
  if (!isOpen(s) || !m?.vote) return;
  const ballots = Object.entries(m.vote.ballots).filter(([who]) => hasVote(s, who));
  m.lastVote = m.vote;
  m.vote = null;
  if (!quorum(s)) {
    tell(s, `noq-close:${id}:${m.votes}`, "no-quorum", id);
    return;
  }
  const n = (c) => ballots.filter(([, b]) => b.choice === c).length;
  const yes = n("yes"), no = n("no"), abstain = n("abstain");
  const passed = m.changesArticles ? yes + no > 0 && yes * 4 >= (yes + no) * 3 : yes > no;
  Object.assign(m, { status: "decided", passed, meetingNo: meetingNo(s) });
  const data = { yes, no, abstain, passed };
  makeDocument(s, `result:${id}`, "result", id, data);
  tell(s, `result:${id}`, "result", id, data);
  if (passed && !m.done && (!m.responsible || hasLeft(s, m.responsible))) findResponsible(s, id);
}

function openMeeting(s, at) {
  if (!notOpenYet(s) || !s.meeting || at < meetingDate(s) - DAY) return;
  s.phase = s.phase === "before" ? "open1" : "open2";
  for (const m of Object.values(s.motions)) if (m.status === "withdrawn") m.status = "dead";
  for (const [id, r] of Object.entries(s.room)) if (r.at < at - DAY) delete s.room[id];
}

function askToSign(s, no, at) {
  const min = s.minutes[no];
  min.askedAt = at;
  min.asks++;
  task(s, `sign:${no}:${min.asks}`, "sign-minutes");
}

function writeMinutes(s, no, at) {
  const min = s.minutes[no];
  const data = { results: min.results };
  if (min.corrections.length) data.corrections = min.corrections;
  makeDocument(s, `minutes:${no}:${min.corrections.length}`, "minutes", null, data);
  askToSign(s, no, at);
}

function closeMeeting(s, at) {
  if (!isOpen(s)) return;
  const no = meetingNo(s);
  for (const m of Object.values(s.motions)) m.vote = null;
  s.room = {};
  s.closed = no;
  s.minutes[no] = {
    results: Object.entries(s.motions)
      .filter(([, m]) => m.status === "decided" && m.meetingNo === no)
      .map(([id, m]) => ({ motion: id, passed: m.passed })),
    corrections: [],
    asks: 0,
    signed: false,
  };
  const left = standing(s);
  s.phase = no === 1 && left.length ? "between" : "done";
  if (s.phase === "between") {
    for (const [giver, p] of Object.entries(s.proxies)) {
      if (p.takenBack) delete s.proxies[giver];
      else if (p.void) voidProxy(s, giver);
    }
    mailAll(s, "second-invitation", "2", null, { motions: left });
  } else {
    for (const id of left) s.motions[id].status = "dead";
  }
  writeMinutes(s, no, at);
}

function sign(s, at) {
  const no = s.closed;
  const min = s.minutes[no];
  if (!min || min.signed) return;
  min.signed = true;
  mailAll(s, "minutes", `${no}`);
  for (const { motion: id, passed } of min.results) {
    const m = s.motions[id];
    if (!passed || !m.responsible || hasLeft(s, m.responsible)) continue;
    m.signedAt = at;
    mail(s, m.responsible, "your-task", id, id);
  }
}

// ---------- what falls due ----------

function deadlines(s) {
  const list = [];
  if (s.meeting && s.phase === "before") {
    const { date } = s.meeting;
    if (!s.invited) {
      list.push({
        at: date - 21 * DAY,
        run: () => {
          for (const [id, m] of Object.entries(s.motions)) {
            if ((m.status !== "live" && m.status !== "withdrawn") || supporters(s, m).length >= 2) continue;
            if (m.status === "live") mail(s, m.by, "motion-unsupported", id, id);
            m.status = "out";
          }
          s.invited = true;
          makeDocument(s, "agenda", "agenda", null, { motions: standing(s) });
          mailAll(s, "invitation", "1");
        },
      });
    } else if (!s.reminded) {
      list.push({
        at: date - 7 * DAY,
        run: () => {
          s.reminded = true;
          for (const id of everybody(s))
            if (hasVote(s, id) && s.said[id] === undefined && !s.proxies[id]) mail(s, id, "reminder", "1");
        },
      });
    }
  }
  // a proxy for somebody who has still not turned out to be a member is answered when time is up
  if (s.meeting && notOpenYet(s) && s.parked.some((p) => isMember(s, p.from))) {
    list.push({
      at: meetingDate(s) - 48 * HOUR + 1,
      run: () => {
        for (const p of s.parked)
          if (isMember(s, p.from)) mail(s, p.from, "proxy-refused", `${p.to}:holder:${meetingNo(s)}`);
        s.parked = s.parked.filter((p) => !isMember(s, p.from));
      },
    });
  }
  const min = s.minutes[s.closed];
  if (min && !min.signed) list.push({ at: min.askedAt + 14 * DAY, run: (t) => askToSign(s, s.closed, t) });
  for (const [id, m] of Object.entries(s.motions)) {
    if (m.signedAt === undefined || m.done || m.overdue || hasLeft(s, m.responsible)) continue;
    list.push({
      at: m.signedAt + 60 * DAY,
      run: () => {
        m.overdue = true;
        mail(s, m.responsible, "task-overdue", id, id);
      },
    });
  }
  return list.sort((a, b) => a.at - b.at);
}

function catchUp(s, t) {
  for (let d = deadlines(s)[0]; d && d.at <= t; d = deadlines(s)[0]) d.run(t);
}

// ---------- the events ----------

const apply = {
  "member.joined": (s, { member: id, email }) => {
    const p = person(s, id);
    if (p.joined || p.left) return;
    Object.assign(p, { joined: true, email: email ?? null, late: s.invited });
    if (s.invited && s.phase !== "done") {
      if (meetingNo(s) === 1) mail(s, id, "invitation", "1");
      else mail(s, id, "second-invitation", "2", null, { motions: standing(s) });
    }
    retryParked(s);
  },

  "member.left": (s, { member: id }) => {
    const p = person(s, id);
    if (p.left) return;
    p.left = true;
    s.roomV++;
    delete s.room[id];
    delete s.proxies[id];
    s.parked = s.parked.filter((x) => x.from !== id);
    for (const [giver, proxy] of Object.entries(s.proxies)) {
      if (proxy.to !== id || s.phase === "done") continue;
      if (isOpen(s)) proxy.void = true;
      else voidProxy(s, giver);
    }
    retryParked(s);
    for (const [mid, m] of Object.entries(s.motions)) {
      if (m.by === id && m.status === "live") withdraw(s, mid, m);
      if (m.responsible === id && m.status === "decided" && m.passed && !m.done) findResponsible(s, mid);
    }
  },

  "fee.paid": (s, { member: id }) => {
    const p = person(s, id);
    if (!p.paid) s.roomV++;
    p.paid = true;
  },

  "meeting.called": (s, { meeting, date }) => {
    if (s.meeting) return;
    s.meeting = { id: meeting, date };
    for (const [id, m] of Object.entries(s.motions))
      if ((m.status === "live" || m.status === "withdrawn") && m.sentAt > date - 28 * DAY) lateMotion(s, id, m);
  },

  "motion.sent": (s, p, at) => {
    const m = motion(s, p.motion);
    if (m.status !== "unsent") return;
    Object.assign(m, {
      status: "live", by: p.by, text: p.text, about: p.about ?? null,
      responsible: p.responsible ?? null, changesArticles: !!p.changesArticles, sentAt: at,
    });
    if (hasLeft(s, p.by)) m.status = "out";
    else if (s.invited || (s.meeting && at > s.meeting.date - 28 * DAY)) lateMotion(s, p.motion, m);
    const early = m.early;
    m.early = [];
    for (const e of early) {
      if (e.text !== undefined) changeText(s, p.motion, m, e.by, e.text, e.at);
      else if (e.by === m.by && m.status === "live") withdraw(s, p.motion, m);
    }
  },

  "motion.supported": (s, { motion: id, by }) => {
    motion(s, id).supporters[by] = true;
  },

  "motion.changed": (s, { motion: id, by, text }, at) => {
    const m = motion(s, id);
    if (m.status === "unsent") m.early.push({ by, text, at });
    else changeText(s, id, m, by, text, at);
  },

  "motion.withdrawn": (s, { motion: id, by }) => {
    const m = motion(s, id);
    if (m.status === "unsent") m.early.push({ by });
    else if (m.status === "live" && m.by === by && notOpenYet(s)) withdraw(s, id, m);
  },

  "motion.takenOver": (s, { motion: id, by }) => takeOver(s, id, motion(s, id), by),

  "mail.returned": (s, { member: id }) => {
    if (!hasLeft(s, id)) task(s, `telephone:${id}`, "telephone", id);
  },

  "attendance.said": (s, { member: id, coming }) => {
    s.said[id] = !!coming;
  },

  "proxy.given": (s, { from, to }, at) => giveProxy(s, { from, to, at, seq: ++s.seq }),

  "proxy.takenBack": (s, { from }) => {
    s.parked = s.parked.filter((x) => x.from !== from);
    if (notOpenYet(s)) delete s.proxies[from];
    // too late for the first meeting, in time for a second one
    else if (s.phase === "open1" && s.proxies[from]) s.proxies[from].takenBack = true;
  },

  "meeting.opened": (s, _, at) => openMeeting(s, at),

  "member.arrived": (s, { member: id }, at) => {
    if (hasLeft(s, id) || s.room[id]?.in) return;
    s.room[id] = { in: true, at };
    s.roomV++;
  },

  "member.wentHome": (s, { member: id }) => {
    if (!s.room[id]?.in) return;
    s.room[id].in = false;
    s.roomV++;
  },

  "vote.opened": (s, { motion: id }) => openVote(s, id),
  "ballot.cast": (s, p) => cast(s, p),
  "vote.closed": (s, { motion: id }) => closeVote(s, id),
  "meeting.closed": (s, _, at) => closeMeeting(s, at),

  "minutes.corrected": (s, { text }, at) => {
    const min = s.minutes[s.closed];
    if (!min || min.signed || min.corrections.includes(text)) return;
    min.corrections.push(text);
    writeMinutes(s, s.closed, at);
  },

  "minutes.signed": (s, _, at) => sign(s, at),

  "task.done": (s, { motion: id }) => {
    motion(s, id).done = true;
  },
};

// ---------- doing it ----------

// The call an entry stands for now; null when it is no longer wanted, undefined when it must wait.
function resolve(s, e) {
  if (!e.mail) {
    return e.input.kind === "telephone" && hasLeft(s, e.input.member) ? null : e;
  }
  const { to, kind, about, data } = e.mail;
  const p = s.members[to];
  if (p?.left) return null;
  if (!p?.joined) return undefined;
  if (p.email) return { op: "mail.send", input: { to, kind, about, data } };
  return { op: "office.task", input: { kind: "letter", member: to, about, data: { ...data, kind } } };
}

async function run(event, { db, call, now, later }) {
  const s = db.get("assembly", "state") ?? fresh();
  const t = now();
  if (!event || !s.seen[event.id]) {
    catchUp(s, t);
    if (event && apply[event.type]) {
      apply[event.type](s, event.payload ?? {}, event.at);
      s.seen[event.id] = true;
      catchUp(s, t);
    }
    db.put("assembly", "state", s);
  }

  const next = deadlines(s)[0];
  // one timer per moment, so that a timer being tried again is never replaced by the next one
  if (next) later(`due:${next.at}`, next.at, "due", {});

  const waiting = [];
  for (const e of s.out) {
    if (db.get("made", e.key)) continue;
    const c = resolve(s, e);
    if (c === undefined) waiting.push(e);
    if (!c) continue;
    await call(c.op, c.input, e.key);
    db.put("made", e.key, {});
  }
  if (waiting.length !== s.out.length) {
    s.out = waiting;
    db.put("assembly", "state", s);
  }
}

export const on = Object.fromEntries(Object.keys(apply).map((type) => [type, run]));
// the timer is not an event from outside: it only does what has fallen due
on.due = (_, ctx) => run(null, ctx);

// should a timer or a call ever have been given up on, this takes it up again
export const jobs = { sweep: { every: "1 hour", run: (ctx) => run(null, ctx) } };
