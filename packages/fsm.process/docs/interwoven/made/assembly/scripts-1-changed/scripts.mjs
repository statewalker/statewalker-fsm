// The general assembly of Tarn Hollow Community Energy.
//
// Two scripts:
//   assembly  one run that hears every event and every deadline, in order, and decides.
//             All it knows is one database row, written once per input, together with
//             what has to be sent for that input. So a stop never leaves half a decision.
//   post      one run per recipient (a member, the office, the hall, the documents).
//             It delivers in order, and a system that fails holds up only its own line.

const DAY = 864e5;
const HOUR = 36e5;

const EVENTS = [
  "member.joined", "member.left", "fee.paid", "meeting.called", "motion.sent", "motion.supported",
  "motion.changed", "motion.withdrawn", "motion.takenOver", "mail.returned", "attendance.said",
  "proxy.given", "proxy.takenBack", "meeting.opened", "member.arrived", "member.wentHome",
  "vote.opened", "ballot.cast", "vote.closed", "meeting.closed", "minutes.corrected",
  "minutes.signed", "task.done", "letter.vote",
];

const fresh = () => ({
  seq: -1, out: [],
  date: null, invited: false, reminded: false,
  phase: "before1", // before1, open1, before2, open2, over
  members: {}, motions: {}, proxies: {}, refused: {}, said: {}, telephoned: {},
  room: {}, arrived: {}, votes: {},
  minutes: null, // those of the last meeting that was closed
  waiting: {}, // events of members whose joining we have not heard of yet
  early: {}, // events about motions we have not received yet
});

// ---------------------------------------------------------------- who is who

const get = (table, id) => (Object.hasOwn(table, id) ? table[id] : undefined);
const isMember = (s, id) => !!(get(s.members, id)?.joined && !s.members[id].left);
const members = (s) => Object.keys(s.members).filter((id) => isMember(s, id));
const hasVote = (s, id) => isMember(s, id) && s.members[id].paid === true && !s.members[id].late;
const voters = (s) => members(s).filter((id) => hasVote(s, id));
const meetingDate = (s) => (s.phase.endsWith("2") ? s.date + 14 * DAY : s.date);
const isOpen = (s) => s.phase.startsWith("open");
const isBefore = (s) => s.phase.startsWith("before");

/** The member whose room presence makes `giver`'s proxy of use today, if any. */
const holderOf = (s, giver) => (s.arrived[giver] ? undefined : get(s.proxies, giver)?.to);

/** The member's vote by letter on this motion, if it is of use today. */
const letterOf = (s, motion, id) =>
  s.arrived[id] ? undefined : get(s.motions[motion].letters ?? {}, id);

const quorum = (s, motion) => {
  const all = voters(s);
  const here = all.filter((id) => {
    const h = holderOf(s, id);
    return s.room[id] || letterOf(s, motion, id) !== undefined ||
      (h !== undefined && s.room[h] && isMember(s, h));
  });
  return here.length * 3 >= all.length;
};

// ---------------------------------------------------------------- what goes out

const post = (s, channel, key, op, input, member = null) =>
  s.out.push({ channel, key, op, input, member });

/** A mail, or a letter from the office for a member without a mail address. */
function mail(s, to, kind, reason, about = null, data = {}) {
  if (!isMember(s, to)) return;
  const key = `mail:${kind}:${to}:${reason}`;
  if (s.members[to].email) post(s, `m:${to}`, key, "mail.send", { to, kind, about, data }, to);
  else post(s, `m:${to}`, key, "office.task",
    { kind: "letter", member: to, about, data: { ...data, kind } }, to);
}
const mailAll = (s, kind, reason, about, data) => {
  for (const id of members(s)) mail(s, id, kind, reason, about, data);
};
const task = (s, key, kind, member, about, data = {}) =>
  post(s, "office", key, "office.task", { kind, member, about, data }, member);
const document = (s, key, kind, about, data) =>
  post(s, "documents", key, "documents.make", { kind, about, data });
const tell = (s, key, kind, about, data = {}) =>
  post(s, "hall", key, "hall.tell", { kind, about, data });

const agenda = (s) =>
  Object.keys(s.motions).filter((id) => s.motions[id].onAgenda && s.motions[id].status === "live");

// ---------------------------------------------------------------- deadlines

function timers(s) {
  const list = [];
  if (s.date !== null && !s.invited && s.phase === "before1")
    list.push({ at: s.date - 21 * DAY, what: "invite" });
  if (s.date !== null && s.invited && !s.reminded && s.phase === "before1")
    list.push({ at: s.date - 7 * DAY, what: "remind" });
  if (s.minutes && !s.minutes.signed)
    list.push({ at: s.minutes.asked + 14 * DAY, what: "askAgain" });
  for (const [id, m] of Object.entries(s.motions))
    if (m.taskFrom !== undefined && !m.done && !m.overdue && isMember(s, m.responsible))
      list.push({ at: m.taskFrom + 60 * DAY, what: "overdue", motion: id });
  return list.sort((a, b) => a.at - b.at);
}

/** Does everything that is due before `limit` (or at it, when `including`). */
function advance(s, limit, now, including) {
  for (;;) {
    const t = timers(s)[0];
    if (!t || t.at > limit || (t.at === limit && !including)) return;
    if (t.what === "invite") invite(s);
    if (t.what === "remind") {
      s.reminded = true;
      for (const id of voters(s))
        if (get(s.said, id) === undefined && !get(s.proxies, id)) mail(s, id, "reminder", "g");
    }
    if (t.what === "askAgain") askToSign(s, now);
    if (t.what === "overdue") {
      const m = s.motions[t.motion];
      m.overdue = true;
      mail(s, m.responsible, "task-overdue", t.motion, t.motion);
    }
  }
}

function invite(s) {
  s.invited = true;
  for (const [id, m] of Object.entries(s.motions)) {
    if (m.status === "withdrawn") m.status = "out";
    if (m.status !== "live") continue;
    const support = Object.keys(m.supporters).filter((x) => x !== m.by && isMember(s, x));
    if (support.length >= 2) m.onAgenda = true;
    else {
      m.status = "out";
      mail(s, m.by, "motion-unsupported", id, id);
    }
  }
  document(s, "agenda:invitation", "agenda", null, { motions: agenda(s) });
  mailAll(s, "invitation", "g", null, {});
}

// ---------------------------------------------------------------- motions

function withdraw(s, id) {
  const m = s.motions[id];
  delete s.votes[id];
  m.withdrawals++;
  // during a meeting nobody can take it over any more
  m.status = isOpen(s) ? "dead" : "withdrawn";
  if (s.invited) mailAll(s, "motion-withdrawn", `${id}:${m.withdrawals}`, id);
  const taker = m.pendingTaker;
  delete m.pendingTaker;
  if (taker && m.status === "withdrawn") takeOver(s, id, taker);
}

function takeOver(s, id, by) {
  const m = s.motions[id];
  if (!isBefore(s) || !isMember(s, by) || !m.supporters[by] || m.by === by) return;
  if (m.status === "live" && !m.withdrawals) m.pendingTaker = by; // the withdrawal is still to come
  if (m.status !== "withdrawn") return;
  m.by = by;
  m.status = "live";
  if (s.invited) mailAll(s, "motion-stands", `${id}:${m.withdrawals}`, id);
}

/** A passed motion whose responsible person has gone needs another one. */
function needResponsible(s, id) {
  const m = s.motions[id];
  if (!m.passed || m.done || m.searching || !get(s.members, m.responsible)?.left) return;
  m.searching = true;
  task(s, `find-responsible:${id}`, "find-responsible", null, id);
}

// ---------------------------------------------------------------- the meetings

function open(s) {
  s.phase = s.phase.replace("before", "open");
  for (const m of Object.values(s.motions)) if (m.status === "withdrawn") m.status = "dead";
}

function askToSign(s, now) {
  const min = s.minutes;
  min.asked = now;
  min.times++;
  task(s, `sign-minutes:${min.meeting}:${min.times}`, "sign-minutes", null, null,
    { meeting: min.meeting });
}

function makeMinutes(s, now, correction) {
  const min = s.minutes;
  min.version++;
  document(s, `minutes:${min.meeting}:${min.version}`, "minutes", null,
    { results: min.results, ...(correction === undefined ? {} : { correction }) });
  askToSign(s, now);
}

function close(s, now) {
  if (isBefore(s)) open(s);
  const meeting = s.phase === "open1" ? 1 : 2;
  const results = Object.entries(s.motions)
    .filter(([, m]) => m.decidedIn === meeting)
    .map(([motion, m]) => ({ motion, passed: m.passed }));
  s.votes = {};
  s.room = {};
  s.arrived = {};
  const left = agenda(s);
  if (meeting === 1 && left.length) {
    s.phase = "before2";
    mailAll(s, "second-invitation", "g", null, { motions: left });
    for (const [giver, p] of Object.entries(s.proxies)) {
      if (p.takenBack) delete s.proxies[giver];
      else if (!isMember(s, p.to)) voidProxy(s, giver);
    }
  } else {
    s.phase = "over";
    for (const id of left) s.motions[id].status = "dead";
  }
  s.minutes = { meeting, results, version: 0, times: 0, asked: now, signed: false, corrections: {} };
  makeMinutes(s, now);
}

function voidProxy(s, giver) {
  const p = s.proxies[giver];
  delete s.proxies[giver];
  mail(s, giver, "proxy-void", p.id);
}

function closeVote(s, id, eventId) {
  const vote = s.votes[id];
  delete s.votes[id];
  const m = s.motions[id];
  m.lastBallots = vote.ballots;
  if (s.phase === "open1" && !quorum(s, id)) return tell(s, `no-quorum:${eventId}`, "no-quorum", id);
  const n = { yes: 0, no: 0, abstain: 0 };
  for (const [voter, b] of Object.entries(vote.ballots))
    if (isMember(s, voter)) n[b.choice]++;
  for (const voter of voters(s)) {
    const choice = letterOf(s, id, voter);
    if (choice !== undefined) n[choice]++;
  }
  const passed = m.changesArticles
    ? n.yes > 0 && n.yes * 4 >= (n.yes + n.no) * 3
    : n.yes > n.no;
  m.status = "decided";
  m.decidedIn = s.phase === "open1" ? 1 : 2;
  m.passed = passed;
  const data = { ...n, passed };
  document(s, `result:${id}`, "result", id, data);
  tell(s, `result:${id}`, "result", id, data);
  needResponsible(s, id);
}

function ballot(s, p) {
  const { motion, by, choice } = p;
  const voter = p.for;
  if (!["yes", "no", "abstain"].includes(choice)) return;
  const m = get(s.motions, motion);
  const vote = get(s.votes, motion);
  const same = (b) => b && b.by === by && b.choice === choice;
  // the same vote reported a second time is not a second vote
  if (same(get(vote ? vote.ballots : (m?.lastBallots ?? {}), voter))) return;
  const allowed = vote && isMember(s, by) && s.room[by] &&
    (voter === by || holderOf(s, voter) === by) &&
    hasVote(s, voter) && !get(vote.ballots, voter) && m.about !== voter;
  if (allowed) {
    vote.ballots[voter] = { by, choice };
    return;
  }
  const key = `ballot-refused:${JSON.stringify([motion, vote?.id ?? null, by, voter, choice])}`;
  tell(s, key, "ballot-refused", motion, { by, for: voter });
}

// ---------------------------------------------------------------- votes by letter

/** Forgets which letters were refused, so that a new one gets an answer again. */
function forgetRefused(refused, motion) {
  for (const k of Object.keys(refused)) if (JSON.parse(k)[0] === motion) delete refused[k];
}

function letter(s, p, e) {
  const { member, motion, choice } = p;
  if (!["yes", "no", "abstain"].includes(choice)) return;
  const m = get(s.motions, motion);
  // the same letter reported a second time is not a new one
  if (m && get(m.letters ?? {}, member) === choice) return;
  const proxy = get(s.proxies, member);
  const why = s.members[member].late ? "joined-late"
    : m?.about === member ? "about"
    : !(m?.onAgenda && m.status === "live") ? "agenda"
    : proxy && !proxy.takenBack ? "proxy"
    : !(isBefore(s) && e.at <= meetingDate(s) - 48 * HOUR)
      ? (s.phase.endsWith("1") ? "late-first" : "late-second")
    : null;
  const refused = ((s.letterRefused ??= {})[member] ??= {});
  if (why) {
    const what = JSON.stringify([motion, choice, why]);
    if (refused[what]) return;
    refused[what] = true;
    return mail(s, member, "letter-refused", e.id, motion);
  }
  (m.letters ??= {})[member] = choice;
  forgetRefused(refused, motion);
  mail(s, member, "letter-accepted", e.id, motion);
}

/** A proxy takes the place of all the letters of its giver. */
function dropLetters(s, member) {
  for (const m of Object.values(s.motions))
    if (m.status !== "decided") delete m.letters?.[member];
  delete s.letterRefused?.[member];
}

/** The letters were about another text. */
function voidLetters(s, motion, version) {
  const m = s.motions[motion];
  for (const id of Object.keys(m.letters ?? {}))
    mail(s, id, "letter-void", `${motion}:${version}`, motion);
  delete m.letters;
  for (const refused of Object.values(s.letterRefused ?? {})) forgetRefused(refused, motion);
}

// ---------------------------------------------------------------- events

/** Keeps an event of a member we have not heard of, to hear it when they have joined. */
function unknown(s, who, e) {
  const known = get(s.members, who);
  if (known?.joined || known?.left) return false;
  (s.waiting[who] ??= []).push(e);
  return true;
}

const on = {
  "member.joined"(s, p, e, now) {
    const old = get(s.members, p.member);
    if (old?.joined || old?.left) return;
    s.members[p.member] = { ...old, joined: true, name: p.name, email: p.email ?? null, late: s.invited };
    if (s.invited && s.phase !== "over") mail(s, p.member, "invitation", "g");
    const waiting = get(s.waiting, p.member) ?? [];
    delete s.waiting[p.member];
    for (const w of waiting) on[w.type](s, w.payload, w, now);
  },

  "member.left"(s, p) {
    const id = p.member;
    if (get(s.members, id)?.left) return;
    s.members[id] = { ...get(s.members, id), left: true };
    delete s.waiting[id];
    delete s.room[id];
    delete s.proxies[id];
    if (isBefore(s))
      for (const [giver, x] of Object.entries(s.proxies)) if (x.to === id) voidProxy(s, giver);
    for (const [motion, m] of Object.entries(s.motions)) {
      if (m.by === id && m.status === "live") withdraw(s, motion);
      if (m.responsible === id) needResponsible(s, motion);
    }
  },

  "fee.paid"(s, p) {
    s.members[p.member] = { ...get(s.members, p.member), paid: true };
  },

  "meeting.called"(s, p) {
    if (s.date === null) s.date = Number(p.date);
  },

  "motion.sent"(s, p, e, now) {
    if (get(s.motions, p.motion) || unknown(s, p.by, e) || !isMember(s, p.by)) return;
    const late = s.date !== null && e.at > s.date - 28 * DAY;
    const m = s.motions[p.motion] = {
      by: p.by, changesArticles: !!p.changesArticles, about: p.about ?? null,
      responsible: p.responsible, texts: [p.text], supporters: {}, withdrawals: 0,
      status: late ? "out" : "live", late, onAgenda: false,
    };
    if (late) mail(s, p.by, "motion-late", p.motion, p.motion);
    const early = get(s.early, p.motion) ?? [];
    delete s.early[p.motion];
    if (m.status === "live") for (const w of early) on[w.type](s, w.payload, w, now);
  },

  "motion.supported"(s, p, e) {
    if (unknown(s, p.by, e) || !isMember(s, p.by)) return;
    const m = get(s.motions, p.motion);
    if (!m) return void (s.early[p.motion] ??= []).push(e);
    m.supporters[p.by] = true;
  },

  "motion.changed"(s, p, e) {
    const m = get(s.motions, p.motion);
    if (!m) return void (s.early[p.motion] ??= []).push(e);
    if (p.by !== m.by || !isMember(s, p.by) || m.texts.includes(p.text)) return;
    if (!["live", "decided"].includes(m.status)) return;
    const inTime = !s.invited ||
      (s.phase === "before1" && m.status === "live" && e.at <= s.date - 15 * DAY);
    m.texts.push(p.text);
    const version = m.texts.length;
    if (!inTime) return mail(s, m.by, "change-too-late", `${p.motion}:${version}`, p.motion);
    if (!s.invited) return;
    voidLetters(s, p.motion, version);
    document(s, `agenda:${p.motion}:${version}`, "agenda", null, { motions: agenda(s) });
    mailAll(s, "agenda-changed", `${p.motion}:${version}`, p.motion);
  },

  "motion.withdrawn"(s, p, e) {
    const m = get(s.motions, p.motion);
    if (!m) return void (s.early[p.motion] ??= []).push(e);
    if (p.by === m.by && m.status === "live" && isBefore(s)) withdraw(s, p.motion);
  },

  "motion.takenOver"(s, p, e) {
    if (!get(s.motions, p.motion)) return void (s.early[p.motion] ??= []).push(e);
    takeOver(s, p.motion, p.by);
  },

  "mail.returned"(s, p) {
    if (!isMember(s, p.member) || get(s.telephoned, p.member)) return;
    s.telephoned[p.member] = true;
    task(s, `telephone:${p.member}`, "telephone", p.member, null);
  },

  "attendance.said"(s, p, e) {
    if (unknown(s, p.member, e)) return;
    s.said[p.member] = !!p.coming;
  },

  "proxy.given"(s, p, e) {
    const { from, to } = p;
    if (unknown(s, from, e) || !isMember(s, from)) return;
    const old = get(s.proxies, from);
    if (old && old.to === to && !old.takenBack) return; // reported twice
    const inTime = isBefore(s) && (s.date === null || e.at <= meetingDate(s) - 48 * HOUR);
    const held = Object.entries(s.proxies)
      .filter(([g, x]) => g !== from && x.to === to && !x.takenBack).length;
    const good = inTime && from !== to && isMember(s, to) && !s.members[from].late && held < 2;
    if (good) {
      s.proxies[from] = { to, id: e.id };
      delete s.refused[from];
      dropLetters(s, from);
      return mail(s, from, "proxy-accepted", e.id);
    }
    const refused = (s.refused[from] ??= {});
    const what = JSON.stringify([to, s.phase]);
    if (refused[what]) return;
    refused[what] = true;
    mail(s, from, "proxy-refused", e.id);
  },

  "proxy.takenBack"(s, p) {
    const x = get(s.proxies, p.from);
    if (!x) return;
    delete s.refused[p.from];
    if (isBefore(s)) delete s.proxies[p.from];
    // too late for the meeting that is on, but not for a second one
    else if (s.phase === "open1") x.takenBack = true;
  },

  "letter.vote"(s, p, e) {
    if (unknown(s, p.member, e) || !isMember(s, p.member)) return;
    letter(s, p, e);
  },

  "meeting.opened"(s, p, e) {
    if (s.date !== null && isBefore(s) && e.at >= meetingDate(s) - DAY) open(s);
  },

  "member.arrived"(s, p, e) {
    if (unknown(s, p.member, e) || !isMember(s, p.member) || s.phase === "over") return;
    // a late report from the first day says nothing about the second
    if (s.phase === "before2" && e.at < meetingDate(s) - DAY) return;
    s.room[p.member] = true;
    s.arrived[p.member] = true;
  },

  "member.wentHome"(s, p) {
    delete s.room[p.member];
  },

  "vote.opened"(s, p, e) {
    const m = get(s.motions, p.motion);
    if (!isOpen(s) || !m?.onAgenda || m.status !== "live" || get(s.votes, p.motion)) return;
    if (s.phase === "open1" && !quorum(s, p.motion))
      return tell(s, `no-quorum:${e.id}`, "no-quorum", p.motion);
    s.votes[p.motion] = { id: e.id, ballots: {} };
  },

  "ballot.cast": (s, p) => ballot(s, p),

  "vote.closed"(s, p, e) {
    if (isOpen(s) && get(s.votes, p.motion)) closeVote(s, p.motion, e.id);
  },

  "meeting.closed"(s, p, e, now) {
    if (s.date === null || s.phase === "over") return;
    if (isOpen(s) || e.at >= meetingDate(s)) close(s, now);
  },

  "minutes.corrected"(s, p, e, now) {
    const min = s.minutes;
    if (!min || min.signed || get(min.corrections, p.text)) return;
    min.corrections[p.text] = true;
    makeMinutes(s, now, p.text);
  },

  "minutes.signed"(s, p, e, now) {
    const min = s.minutes;
    if (!min || min.signed) return;
    min.signed = true;
    mailAll(s, "minutes", String(min.meeting), null, {});
    for (const { motion, passed } of min.results) {
      const m = s.motions[motion];
      if (!passed) continue;
      m.taskFrom = now;
      mail(s, m.responsible, "your-task", motion, motion);
    }
  },

  "task.done"(s, p, e) {
    const m = get(s.motions, p.motion);
    if (!m) return void (s.early[p.motion] ??= []).push(e);
    m.done = true;
  },
};

// ---------------------------------------------------------------- the scripts

export const scripts = {
  async assembly(first, step, env) {
    const load = () => env.db.get("assembly", "ga") ?? fresh();
    let event = first;
    for (let seq = 0; ; seq++) {
      const input = event;
      await step.do("apply", async () => {
        const s = load();
        if (s.seq !== seq) {
          s.seq = seq;
          s.out = [];
          const now = env.now();
          if (input) {
            advance(s, input.at, now, false);
            on[input.type]?.(s, input.payload, input, input.at);
          } else advance(s, now, now, true);
          env.db.put("assembly", "ga", s);
        }
        for (const o of s.out) await env.emit("post.out", o, o.key);
      });
      const until = await step.do("next", async () => timers(load())[0]?.at ?? null);
      event = await step.waitForEvent("event", { type: EVENTS, ...(until === null ? {} : { until }) });
    }
  },

  async post(first, step, env) {
    let message = first.payload;
    for (;;) {
      const { op, input, key, member } = message;
      for (;;) {
        try {
          await step.do("deliver", async () => {
            // somebody who has left in the meantime gets nothing more
            if (member && env.db.get("assembly", "ga")?.members[member]?.left) return null;
            return env.call(op, input, key);
          });
          break;
        } catch {
          // the runner has given up for now; we do not
          await step.sleep("later", "1 hour");
        }
      }
      let next = null;
      while (!next) next = await step.waitForEvent("message", { type: "post.out" });
      message = next.payload;
    }
  },
};

/** Which runs hear an event. */
export function route(event) {
  if (event.type === "post.out")
    return [{ script: "post", id: event.payload.channel, start: true }];
  if (EVENTS.includes(event.type)) return [{ script: "assembly", id: "ga", start: true }];
  return [];
}
