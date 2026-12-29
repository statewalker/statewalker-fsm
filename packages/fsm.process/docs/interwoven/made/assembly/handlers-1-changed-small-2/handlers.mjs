// The general assembly of Tarn Hollow Community Energy.
//
// Everything is kept in ONE row, written once per event: an event is taken in
// wholly or not at all, whenever the machine stops. What has to be done outside
// is written into an outbox in the same write, and sent from there afterwards,
// in order, each with a key that names its reason.

const HOUR = 36e5;
const DAY = 864e5;

const fresh = () => ({
  seen: {},
  asked: {},      // reasons for which something was already queued
  outbox: [],
  docs: {},       // our key of a document -> its id outside
  members: {},
  paid: {},
  said: {},
  proxies: {},    // giver -> holder
  proxySeq: {},
  pendingProxy: {},
  parked: {},     // mail for somebody we have not yet heard of
  motions: {},
  meeting: null,  // { date, n: 1|2, open, done }
  invited: false,
  reminded: false,
  agenda: null,   // key of the newest agenda document
  room: {},
  arrived: {},    // who has been there in person at this meeting
  votes: {},
  minutes: [],
  letters: {},    // motion -> member -> { choice }: letters that stand
  letterSeq: {},  // motion -> member -> how many letters were accepted
  pendingLetters: {}, // letters of a member we have not yet heard of
});

// ---------- who is who ----------

const known = (S, id) => S.members[id]?.joined === true;
const isMember = (S, id) => known(S, id) && !S.members[id].left;
const hasLeft = (S, id) => S.members[id]?.left === true;
const hasVote = (S, id) => isMember(S, id) && !S.members[id].late && S.paid[id] === true;
const members = (S) => Object.keys(S.members).filter((id) => isMember(S, id));
const motions = (S) => Object.entries(S.motions).filter(([, m]) => m.sent);

// ---------- the meeting's times ----------

const meetingDate = (S) => S.meeting.date + (S.meeting.n === 2 ? 14 * DAY : 0);
const isOpen = (S) => S.meeting?.open === true;
const isOver = (S) => S.meeting?.done === true;
const nearMeeting = (S, t) => S.meeting && !isOver(S) && t >= meetingDate(S) - DAY;

// ---------- what goes outside ----------

function queue(S, key, op, input, extra = {}) {
  if (S.asked[key]) return;
  S.asked[key] = 1;
  S.outbox.push({ key, op, input, ...extra });
}

// A mail, or for a member without an address a letter from the office.
function mail(S, to, kind, reason, { about = null, data = {}, doc } = {}) {
  if (to === null || to === undefined || hasLeft(S, to)) return;
  const key = `mail:${kind}:${to}:${reason}`;
  if (!known(S, to)) {
    (S.parked[to] ??= []).push({ kind, reason, about, data, doc });
    return;
  }
  if (S.members[to].email) queue(S, key, "mail.send", { to, kind, about, data }, { member: to, doc });
  else queue(S, key, "office.task", { kind: "letter", member: to, about, data: { ...data, kind } }, { member: to, doc });
}

const mailAll = (S, kind, reason, opts) => members(S).forEach((id) => mail(S, id, kind, reason, opts));

const motionData = (m) => ({ title: m.sent.title, text: m.text });

// ---------- the agenda and the invitation ----------

function makeAgenda(S, key) {
  const ids = motions(S).filter(([, m]) => m.status === "agenda").map(([id]) => id);
  queue(S, key, "documents.make", { kind: "agenda", about: null, data: { motions: ids } });
  S.agenda = key;
}

const invite = (S, id) =>
  mail(S, id, "invitation", "g", { data: { date: S.meeting.date }, doc: S.agenda });

function sendInvitation(S) {
  S.invited = true;
  for (const [id, m] of motions(S)) {
    if (m.status === "withdrawn") m.status = "dead";
    if (m.status !== "open") continue;
    const support = Object.keys(m.supporters).filter((s) => s !== m.maker && isMember(S, s));
    if (support.length >= 2) m.status = "agenda";
    else {
      m.status = "dead";
      mail(S, m.maker, "motion-unsupported", id, { about: id });
    }
  }
  makeAgenda(S, "agenda:0");
  members(S).forEach((id) => invite(S, id));
}

// ---------- everything that becomes due by time ----------

function dueTimes(S) {
  const out = [];
  const mt = S.meeting;
  if (mt && !mt.done && mt.n === 1 && !mt.open) {
    if (!S.invited) out.push(mt.date - 21 * DAY);
    else if (!S.reminded) out.push(mt.date - 7 * DAY);
  }
  const last = S.minutes.at(-1);
  if (last && !last.signed) out.push(last.asked + 14 * DAY);
  for (const [, m] of motions(S)) if (overduePending(S, m)) out.push(m.overdueAt);
  return out;
}

const overduePending = (S, m) =>
  m.overdueAt !== undefined && !m.overdueSent && !m.done && !hasLeft(S, m.sent.responsible);

function advance(S, t) {
  const mt = S.meeting;
  if (mt && !mt.done && mt.n === 1 && !mt.open) {
    if (!S.invited && t >= mt.date - 21 * DAY) sendInvitation(S);
    if (S.invited && !S.reminded && t >= mt.date - 7 * DAY) {
      S.reminded = true;
      for (const id of members(S))
        if (hasVote(S, id) && S.said[id] === undefined && !S.proxies[id])
          mail(S, id, "reminder", "g", { data: { date: mt.date } });
    }
  }
  const last = S.minutes.at(-1);
  if (last && !last.signed && t >= last.asked + 14 * DAY) askToSign(S, last, t);
  for (const [id, m] of motions(S))
    if (overduePending(S, m) && t >= m.overdueAt) {
      m.overdueSent = true;
      mail(S, m.sent.responsible, "task-overdue", id, { about: id });
    }
}

// ---------- motions ----------

function announce(S, id, m, kind) {
  // before the invitation no word is said
  if (S.invited) mailAll(S, kind, `${id}:${m.withdrawals}`, { about: id, data: motionData(m) });
}

function withdraw(S, id, m, t) {
  m.status = "withdrawn";
  m.withdrawals++;
  announce(S, id, m, "motion-withdrawn");
  // a taking over that was reported ahead of the withdrawal
  const early = Object.entries(m.early).find(([by, at]) => t - at <= DAY && mayTakeOver(S, m, by));
  m.early = {};
  if (early && !isOpen(S)) takeOver(S, id, m, early[0]);
}

const mayTakeOver = (S, m, by) =>
  by !== m.maker && m.supporters[by] && isMember(S, by) && !m.tookOver[by];

function takeOver(S, id, m, by) {
  m.maker = by;
  m.tookOver[by] = 1;
  m.status = S.invited ? "agenda" : "open";
  announce(S, id, m, "motion-stands");
}

const standing = (m) => m.status === "open" || m.status === "agenda";

function changeText(S, id, m, by, text, t) {
  if (by !== m.maker || !standing(m) || m.changes.includes(text)) return; // a repeat
  m.changes.push(text);
  if (text === m.text) return;
  const n = m.changes.length;
  if (m.status === "agenda") {
    if (t > S.meeting.date - 15 * DAY) {
      mail(S, by, "change-too-late", `${id}:${n}`, { about: id });
      return;
    }
    m.text = text;
    voidLetters(S, id, n);
    const key = `agenda:${id}:${n}`;
    makeAgenda(S, key);
    mailAll(S, "agenda-changed", `${id}:${n}`, { about: id, data: motionData(m), doc: key });
  } else {
    m.text = text;
    voidLetters(S, id, n);
  }
}

function refuseLate(S, id, m) {
  m.status = "late";
  mail(S, m.maker, "motion-late", id, { about: id });
}

const motionRow = (S, id) =>
  (S.motions[id] ??= {
    sent: null, supporters: {}, early: {}, tookOver: {}, changes: [], before: [], withdrawals: 0,
  });

// ---------- proxies ----------

function giveProxy(S, from, to, t, heardAt = t) {
  if (hasLeft(S, from)) return;
  if (!known(S, from)) {
    S.pendingProxy[from] = { to, at: t };
    return;
  }
  if (S.proxies[from] === to) return;
  const held = Object.entries(S.proxies).filter(([f, h]) => h === to && f !== from).length;
  let why = null;
  if (isOver(S) || isOpen(S) || (S.meeting && heardAt > meetingDate(S) - 2 * DAY)) why = "too-late";
  else if (from === to || !isMember(S, to)) why = "no-such-holder";
  else if (S.members[from].late) why = "no-vote";
  else if (held >= 2) why = "holder-full";
  const seq = S.proxySeq[from] ?? 0;
  if (why) {
    mail(S, from, "proxy-refused", `${to}:${S.meeting?.n ?? 1}:${seq}`, { data: { to, why } });
    return;
  }
  S.proxies[from] = to;
  S.proxySeq[from] = seq + 1;
  // a proxy that we accept voids all the giver's letters, and no word is said
  for (const ls of Object.values(S.letters)) delete ls[from];
  mail(S, from, "proxy-accepted", `${seq + 1}`, { data: { to } });
}

function voidProxy(S, from) {
  const to = S.proxies[from];
  delete S.proxies[from];
  mail(S, from, "proxy-void", `${to}`, { data: { to } });
}

// ---------- letters ----------

// a letter that stands and counts now: the motion is on the agenda, the member
// has a vote, and has not been there in person at this meeting
const letterGood = (S, id, member) =>
  !!S.letters[id]?.[member] &&
  S.motions[id]?.status === "agenda" &&
  hasVote(S, member) &&
  !S.arrived[member];

// a motion's text was changed: its letters are void, and their members hear of it
function voidLetters(S, id, n) {
  const ls = S.letters[id];
  if (!ls) return;
  delete S.letters[id];
  for (const member of Object.keys(ls)) mail(S, member, "letter-void", `${id}:${n}`, { about: id });
}

function letter(S, member, id, choice, t, heardAt = t) {
  if (!["yes", "no", "abstain"].includes(choice) || hasLeft(S, member)) return;
  if (!known(S, member)) {
    (S.pendingLetters[member] ??= []).push({ motion: id, choice, at: t });
    return;
  }
  const m = S.motions[id];
  let why = null;
  if (!S.meeting || isOver(S) || heardAt > meetingDate(S) - 2 * DAY) why = "too-late";
  else if (!S.invited || !m?.sent || m.status !== "agenda") why = "not-on-agenda";
  else if (S.members[member].late) why = "joined-late";
  else if (m.sent.about === member) why = "about-member";
  else if (S.proxies[member]) why = "proxy";
  if (why) {
    // a refused letter changes nothing
    mail(S, member, "letter-refused", `${id}:${why}:${choice}`, { about: id, data: { choice, why } });
    return;
  }
  const cur = S.letters[id]?.[member];
  if (cur && cur.choice === choice) return; // reported twice
  const seq = ((S.letterSeq[id] ??= {})[member] ?? 0) + 1;
  S.letterSeq[id][member] = seq;
  (S.letters[id] ??= {})[member] = { choice };
  mail(S, member, "letter-accepted", `${id}:${seq}`, { about: id, data: { choice } });
}

// ---------- tasks ----------

function checkResponsible(S, id, m) {
  if (m.status === "passed" && !m.done && hasLeft(S, m.sent.responsible))
    queue(S, `find:${id}`, "office.task", { kind: "find-responsible", member: null, about: id, data: {} });
}

// ---------- the meeting itself ----------

const proxyAwake = (S, giver, holder) => S.proxies[giver] === holder && !S.arrived[giver];

function quorum(S, id) {
  if (S.meeting.n === 2) return true;
  const voters = members(S).filter((v) => hasVote(S, v));
  const there = voters.filter(
    (v) =>
      S.room[v] ||
      (S.proxies[v] && !S.arrived[v] && S.room[S.proxies[v]]) ||
      letterGood(S, id, v),
  );
  return voters.length > 0 && there.length * 3 >= voters.length;
}

const tell = (S, key, kind, about, data = {}) => queue(S, `hall:${key}`, "hall.tell", { kind, about, data });

function openVote(S, id) {
  const m = S.motions[id];
  if (!isOpen(S) || m?.status !== "agenda") return;
  const v = (S.votes[id] ??= { n: 0, open: false, ballots: {} });
  if (v.open) return;
  v.n++;
  v.ballots = {};
  if (quorum(S, id)) v.open = true;
  else tell(S, `quorum:${id}:${v.n}:open`, "no-quorum", id);
}

function cast(S, { motion: id, by, for: giver, choice }) {
  const m = S.motions[id];
  const v = S.votes[id];
  const before = v?.ballots[giver];
  if (before && before.by === by && before.choice === choice) return; // reported twice
  const ok =
    v?.open &&
    ["yes", "no", "abstain"].includes(choice) &&
    isMember(S, by) && S.room[by] &&
    (by === giver || proxyAwake(S, giver, by)) &&
    hasVote(S, giver) &&
    !before &&
    !letterGood(S, id, giver) &&
    m.sent.about !== giver;
  if (ok) v.ballots[giver] = { by, choice };
  else tell(S, `ballot:${id}:${v?.n ?? 0}:${v?.open ? 1 : 0}:${by}:${giver}:${choice}`, "ballot-refused", id, { by, for: giver });
}

function closeVote(S, id) {
  const m = S.motions[id];
  const v = S.votes[id];
  if (!v?.open) return;
  v.open = false;
  if (!quorum(S, id)) {
    tell(S, `quorum:${id}:${v.n}:close`, "no-quorum", id);
    return;
  }
  const count = { yes: 0, no: 0, abstain: 0 };
  for (const [giver, b] of Object.entries(v.ballots)) if (!hasLeft(S, giver)) count[b.choice]++;
  // the letters that stand, of those who did not cast in the room
  for (const giver of Object.keys(S.letters[id] ?? {}))
    if (!v.ballots[giver] && letterGood(S, id, giver)) count[S.letters[id][giver].choice]++;
  const { yes, no } = count;
  const passed = m.sent.changesArticles ? yes + no > 0 && yes * 4 >= (yes + no) * 3 : yes > no;
  m.status = passed ? "passed" : "failed";
  m.decidedAt = S.meeting.n;
  const data = { ...count, passed };
  queue(S, `result:${id}`, "documents.make", { kind: "result", about: id, data });
  tell(S, `result:${id}`, "result", id, data);
  checkResponsible(S, id, m);
}

function openMeeting(S, t) {
  if (!nearMeeting(S, t) || isOpen(S)) return;
  S.meeting.open = true;
  for (const [, m] of motions(S)) if (m.status === "withdrawn") m.status = "dead";
  // the closing was reported ahead of the opening
  if (S.meeting.closedEarly !== undefined && t - S.meeting.closedEarly <= HOUR) closeMeeting(S, t);
}

function makeMinutes(S, rec, t) {
  const key = `minutes:${rec.n}:${rec.version}`;
  queue(S, key, "documents.make", { kind: "minutes", about: null, data: { results: rec.results, ...(rec.text ? { correction: rec.text } : {}) } });
  rec.doc = key;
  askToSign(S, rec, t);
}

function askToSign(S, rec, t) {
  rec.asked = t;
  rec.asks++;
  queue(S, `sign:${rec.n}:${rec.asks}`, "office.task", { kind: "sign-minutes", member: null, about: null, data: { meeting: rec.n } }, { doc: rec.doc });
}

function closeMeeting(S, t) {
  if (!isOpen(S)) {
    if (nearMeeting(S, t)) S.meeting.closedEarly = t;
    return;
  }
  const n = S.meeting.n;
  const results = motions(S)
    .filter(([, m]) => m.decidedAt === n)
    .map(([motion, m]) => ({ motion, passed: m.status === "passed" }));
  S.meeting.open = false;
  delete S.meeting.closedEarly;
  S.room = {};
  S.arrived = {};
  for (const v of Object.values(S.votes)) v.open = false;

  const rec = { n, results, version: 1, asks: 0, corrections: [], signed: false };
  S.minutes.push(rec);
  makeMinutes(S, rec, t);

  const left = motions(S).filter(([, m]) => m.status === "agenda");
  if (n === 1 && left.length) {
    S.meeting.n = 2;
    // proxies whose holder left while the first meeting was open
    for (const [from, to] of Object.entries(S.proxies)) if (hasLeft(S, to)) voidProxy(S, from);
    mailAll(S, "second-invitation", "g", {
      data: { motions: left.map(([id]) => id), date: meetingDate(S) },
    });
  } else {
    S.meeting.done = true;
    for (const [, m] of left) m.status = "dead";
  }
}

// ---------- events ----------

const apply = {
  "member.joined"(S, { member: id, name, email }, t) {
    if (S.members[id]) return;
    S.members[id] = { joined: true, name, email: email ?? null, late: S.invited };
    for (const p of S.parked[id] ?? []) mail(S, id, p.kind, p.reason, p);
    delete S.parked[id];
    if (S.invited && !isOver(S)) invite(S, id);
    // what was reported before they joined, in the order it came
    const p = S.pendingProxy[id];
    delete S.pendingProxy[id];
    const waiting = [
      ...(S.pendingLetters[id] ?? []).map((l) => ({ ...l, letter: true })),
      ...(p ? [{ ...p, letter: false }] : []),
    ].sort((a, b) => a.at - b.at);
    delete S.pendingLetters[id];
    for (const w of waiting) {
      if (w.letter) letter(S, id, w.motion, w.choice, t, w.at);
      else giveProxy(S, id, w.to, t, w.at);
    }
  },

  "member.left"(S, { member: id }, t) {
    if (hasLeft(S, id)) return;
    S.members[id] = { ...S.members[id], left: true };
    delete S.parked[id];
    delete S.pendingProxy[id];
    delete S.proxies[id];
    delete S.pendingLetters[id];
    delete S.room[id];
    for (const [from, to] of Object.entries(S.proxies)) {
      if (to !== id) continue;
      if (!isOpen(S) && !isOver(S)) voidProxy(S, from);
      // during a meeting it stays (of no use), and is voided if there is a second one
    }
    for (const [mid, m] of motions(S)) {
      if (m.maker === id && standing(m) && !isOver(S)) {
        withdraw(S, mid, m, t);
        if (isOpen(S) && m.status === "withdrawn") m.status = "dead";
        if (m.status !== "agenda" && S.votes[mid]) S.votes[mid].open = false;
      }
      if (m.sent.responsible === id) checkResponsible(S, mid, m);
    }
  },

  "fee.paid"(S, { member }) {
    S.paid[member] = true;
  },

  "meeting.called"(S, { date }) {
    if (S.meeting) return;
    S.meeting = { date, n: 1, open: false, done: false };
    for (const [id, m] of motions(S))
      if (standing(m) && m.received > date - 28 * DAY) refuseLate(S, id, m);
  },

  "motion.sent"(S, p, t) {
    const m = motionRow(S, p.motion);
    if (m.sent || hasLeft(S, p.by) && !known(S, p.by)) return;
    m.sent = { title: p.title, changesArticles: !!p.changesArticles, about: p.about ?? null, responsible: p.responsible };
    m.maker = p.by;
    m.text = p.text;
    m.received = t;
    m.status = "open";
    if (S.invited || (S.meeting && t > S.meeting.date - 28 * DAY)) return refuseLate(S, p.motion, m);
    for (const e of m.before) {
      if (e.type === "change") changeText(S, p.motion, m, e.by, e.text, t);
      else if (e.by === m.maker && standing(m)) withdraw(S, p.motion, m, t);
    }
    m.before = [];
    if (hasLeft(S, m.maker) && standing(m)) withdraw(S, p.motion, m, t);
  },

  "motion.supported"(S, { motion, by }) {
    motionRow(S, motion).supporters[by] = 1;
  },

  "motion.changed"(S, { motion, by, text }, t) {
    const m = motionRow(S, motion);
    if (!m.sent) m.before.push({ type: "change", by, text });
    else changeText(S, motion, m, by, text, t);
  },

  "motion.withdrawn"(S, { motion, by }, t) {
    const m = motionRow(S, motion);
    if (!m.sent) return void m.before.push({ type: "withdraw", by });
    if (by === m.maker && standing(m) && !isOpen(S) && !isOver(S)) withdraw(S, motion, m, t);
  },

  "motion.takenOver"(S, { motion, by }, t) {
    const m = motionRow(S, motion);
    if (isOpen(S) || isOver(S)) return;
    if (m.sent && m.status === "withdrawn") {
      if (mayTakeOver(S, m, by)) takeOver(S, motion, m, by);
    } else if (!m.sent || standing(m)) m.early[by] = t;
  },

  "mail.returned"(S, { member }) {
    if (isMember(S, member))
      queue(S, `telephone:${member}`, "office.task", { kind: "telephone", member, about: null, data: {} }, { member });
  },

  "attendance.said"(S, { member, coming }) {
    S.said[member] = !!coming;
  },

  "proxy.given"(S, { from, to }, t) {
    giveProxy(S, from, to, t);
  },

  "proxy.takenBack"(S, { from }) {
    delete S.pendingProxy[from];
    if (!isOpen(S)) delete S.proxies[from];
  },

  "meeting.opened"(S, _, t) {
    openMeeting(S, t);
  },

  "member.arrived"(S, { member }, t) {
    if (!nearMeeting(S, t) || hasLeft(S, member)) return;
    S.room[member] = true;
    S.arrived[member] = true;
  },

  "member.wentHome"(S, { member }) {
    delete S.room[member];
  },

  "vote.opened"(S, { motion }) {
    openVote(S, motion);
  },

  "ballot.cast"(S, p) {
    cast(S, p);
  },

  "vote.closed"(S, { motion }) {
    closeVote(S, motion);
  },

  "meeting.closed"(S, _, t) {
    closeMeeting(S, t);
  },

  "minutes.corrected"(S, { text }, t) {
    const rec = S.minutes.at(-1);
    if (!rec || rec.signed || rec.corrections.includes(text)) return;
    rec.corrections.push(text);
    rec.text = text;
    rec.version++;
    makeMinutes(S, rec, t);
  },

  "minutes.signed"(S, _, t) {
    const rec = S.minutes.at(-1);
    if (!rec || rec.signed) return;
    rec.signed = true;
    mailAll(S, "minutes", `${rec.n}`, { doc: rec.doc });
    for (const { motion: id, passed } of rec.results) {
      const m = S.motions[id];
      if (!passed || m.done) continue;
      const who = m.sent.responsible;
      if (!hasLeft(S, who)) {
        mail(S, who, "your-task", id, { about: id, data: motionData(m) });
        m.overdueAt = t + 60 * DAY;
      } else checkResponsible(S, id, m);
    }
  },

  "task.done"(S, { motion }) {
    motionRow(S, motion).done = true;
  },

  "letter.vote"(S, { member, motion, choice }, t) {
    letter(S, member, motion, choice, t);
  },
};

// ---------- the machinery ----------

const load = (db) => {
  const S = db.get("assembly", "all") ?? fresh();
  S.letters ??= {};
  S.letterSeq ??= {};
  S.pendingLetters ??= {};
  return S;
};
const save = (db, S) => db.put("assembly", "all", S);

async function flush({ db, call }) {
  for (;;) {
    const S = load(db);
    const item = S.outbox[0];
    if (!item) return;
    let answer;
    if (!(item.member && hasLeft(S, item.member))) {
      const input = item.doc ? { ...item.input, data: { ...item.input.data, document: S.docs[item.doc] } } : item.input;
      answer = await call(item.op, input, item.key);
    }
    if (answer?.document) S.docs[item.key] = answer.document;
    S.outbox.shift();
    save(db, S);
  }
}

async function run(event, ctx) {
  const { db, now, later, cancelLater } = ctx;
  const S = load(db);
  const own = event && (event.type === "tick" || event.type === "flush");
  const t = now();
  advance(S, t);
  if (event && !own && !S.seen[event.id]) {
    apply[event.type](S, event.payload, t);
    S.seen[event.id] = 1;
    advance(S, t); // e.g. a meeting called less than 21 days ahead
  }
  save(db, S);

  const next = Math.min(...dueTimes(S));
  if (Number.isFinite(next)) later("tick", Math.max(next, t + 1000), "tick", {});
  else cancelLater("tick");

  // should the sending fail or stop, this comes back for it
  if (S.outbox.length) later("flush", t + 60_000, "flush", {});
  await flush(ctx);
  cancelLater("flush");
}

export const on = Object.fromEntries([...Object.keys(apply), "tick", "flush"].map((type) => [type, run]));

// A last safety net, should the host ever give up on an event or a timer.
export const jobs = { sweep: { every: "1 hour", run: (ctx) => run(null, ctx) } };
