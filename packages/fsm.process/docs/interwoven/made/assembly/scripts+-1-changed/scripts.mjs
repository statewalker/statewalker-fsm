// The general assembly of Tarn Hollow Community Energy.
//
// Two scripts:
//   assembly  one run. It hears every report, one after another, and watches the dates.
//             It only reads and writes its own record and says what is to be done.
//   post      one run for each thing to be done outside, so that a failing call
//             holds back nothing else.
//
// The record is ONE database row, so each report is taken wholly or not at all.
// What it leads to is kept in the same row (`outbox`) and handed on from there;
// every job has an id naming its reason, so it is done only once.

const HOUR = 36e5;
const DAY = 24 * HOUR;

const fresh = () => ({
  seq: 0, outbox: [],
  members: {}, motions: {}, early: {}, proxies: {}, votes: {}, last: {},
  letters: {}, // votes by letter: letters[motion][member] = choice
  meeting: null, // { date, phase: called | open1 | closed1 | open2 | over, invited, reminded }
  results: [], minutes: null, tasks: {}, done: {}, latest: {},
  room: 0, // goes up whenever who counts may have changed
  n: 0, // makes reasons apart that happen more than once
});
// a record kept before there were letters gets its empty table here
const load = (db) => ({ ...fresh(), ...db.get("assembly", "record") });

// ---------------------------------------------------------------- questions

const member = (S, id) => (S.members[id] ??= {});
const isMember = (S, id) => !!S.members[id]?.joined && !S.members[id].left;
const hasLeft = (S, id) => !!S.members[id]?.left;
const hasVote = (S, id) => isMember(S, id) && !!S.members[id].paid && !S.members[id].late;
const inRoom = (S, id) => isMember(S, id) && !!S.members[id].present;
const everybody = (S) => Object.keys(S.members).filter((id) => isMember(S, id));
const isOpen = (S) => S.meeting?.phase === "open1" || S.meeting?.phase === "open2";
const isOver = (S) => S.meeting?.phase === "over";
const sittingNo = (S) => (["closed1", "open2"].includes(S.meeting?.phase) ? 2 : 1);
const due = (S) => S.meeting.date + (sittingNo(S) === 2 ? 14 * DAY : 0);
const standing = (S) => Object.keys(S.motions).filter((id) => S.motions[id].status === "agenda");
// a proxy sleeps from the moment its giver arrives
const proxyAwake = (S, giver, holder) => S.proxies[giver] === holder && !S.members[giver]?.arrived;

// a letter sleeps like a proxy: from the moment its writer arrives
const letterAwake = (S, id, who) => S.letters[id]?.[who] !== undefined && !S.members[who]?.arrived;

function quorum(S, motion) {
  if (S.meeting.phase === "open2") return true;
  const voters = everybody(S).filter((id) => hasVote(S, id));
  const there = voters.filter(
    (id) =>
      inRoom(S, id) ||
      (S.proxies[id] && inRoom(S, S.proxies[id]) && proxyAwake(S, id, S.proxies[id])) ||
      letterAwake(S, motion, id),
  );
  return there.length * 3 >= voters.length;
}

// ---------------------------------------------------------------- things to do

const job = (S, id, call, then) => {
  // only the newest agenda and minutes are still to be made
  if (call.op === "documents.make" && call.input.kind !== "result") S.latest[call.input.kind] = id;
  S.outbox.push({ id, call, ...(then ? { then } : {}) });
};
const mailJob = (to, kind, about, reason, data = {}) => ({
  id: `mail:${kind}:${about ?? "-"}:${reason}:${to}`,
  call: { op: "mail", input: { to, kind, about: about ?? null, data } },
});
const mail = (S, to, kind, about, reason, data) => {
  if (!isMember(S, to)) return;
  S.outbox.push(mailJob(to, kind, about, reason, data));
};
const mailAll = (S, kind, about, reason, data) => {
  for (const id of everybody(S)) mail(S, id, kind, about, reason, data);
};
const office = (S, id, kind, who, about, data = {}) =>
  job(S, id, { op: "office.task", input: { kind, member: who, about, data } });
const tell = (S, id, kind, about, data = {}) =>
  job(S, `hall:${id}`, { op: "hall.tell", input: { kind, about, data } });

const agendaCall = (S, ids) => ({
  op: "documents.make",
  input: {
    kind: "agenda",
    about: null,
    data: {
      motions: ids,
      texts: Object.fromEntries(ids.map((id) => [id, { title: S.motions[id].title, text: S.motions[id].text }])),
    },
  },
});

function findResponsible(S, motion) {
  const task = S.tasks[motion];
  if (!task || task.done || task.orphaned || !hasLeft(S, task.responsible)) return;
  task.orphaned = true;
  office(S, `find-responsible:${motion}`, "find-responsible", null, motion);
}

// ---------------------------------------------------------------- the dates

function dates(S) {
  const list = [];
  const g = S.meeting;
  if (g?.phase === "called" && !g.invited) list.push({ at: g.date - 21 * DAY, what: "invite" });
  if (g?.phase === "called" && g.invited && !g.reminded) list.push({ at: g.date - 7 * DAY, what: "remind" });
  if (S.minutes && !S.minutes.signed) list.push({ at: S.minutes.asked + 14 * DAY, what: "sign" });
  for (const [motion, t] of Object.entries(S.tasks))
    if (t.told !== undefined && !t.done && !t.overdue && !hasLeft(S, t.responsible))
      list.push({ at: t.told + 60 * DAY, what: "overdue", motion });
  return list.sort((a, b) => a.at - b.at);
}

function invite(S) {
  S.meeting.invited = true;
  for (const [id, m] of Object.entries(S.motions)) {
    if (m.status !== "draft") continue;
    const support = m.supporters.filter((s) => s !== m.by && isMember(S, s));
    if (support.length >= 2) m.status = "agenda";
    else {
      m.status = "dropped";
      mail(S, m.by, "motion-unsupported", id, "invitation");
    }
  }
  job(S, "agenda:invitation", agendaCall(S, standing(S)), everybody(S).map((id) => mailJob(id, "invitation", null, "g")));
}

function passTime(S, now) {
  for (let next = dates(S)[0]; next && next.at <= now; next = dates(S)[0]) {
    if (next.what === "invite") invite(S);
    else if (next.what === "remind") {
      S.meeting.reminded = true;
      for (const id of everybody(S))
        if (hasVote(S, id) && S.members[id].coming === undefined && !S.proxies[id])
          mail(S, id, "reminder", null, "g");
    } else if (next.what === "sign") {
      // one asking, even if several fortnights went by unheard
      S.minutes.asked = now;
      S.minutes.asks++;
      office(S, `sign-minutes:${++S.n}`, "sign-minutes", null, null);
    } else {
      const t = S.tasks[next.motion];
      t.overdue = true;
      mail(S, t.responsible, "task-overdue", next.motion, "once");
    }
  }
}

// ---------------------------------------------------------------- motions

const isLate = (S, received) => !!S.meeting && received > S.meeting.date - 28 * DAY;

function makeLate(S, id) {
  const m = S.motions[id];
  m.status = "late";
  mail(S, m.by, "motion-late", id, "once");
}

// The motion is withdrawn by its maker, or its maker has left.
function withdraw(S, id) {
  const m = S.motions[id];
  if (m.status === "draft") m.status = "dropped";
  else if (m.status === "agenda") {
    // during a sitting nobody can take it over any more
    m.status = isOpen(S) ? "dead" : "withdrawn";
    delete S.votes[id];
    mailAll(S, "motion-withdrawn", id, ++S.n);
  }
}

function change(S, id, text, now) {
  const m = S.motions[id];
  if (m.text === text) return;
  if (m.status === "draft") m.text = text;
  else if (m.status === "agenda" && now <= S.meeting.date - 15 * DAY) {
    m.text = text;
    const n = ++S.n;
    job(S, `agenda:${n}`, agendaCall(S, standing(S)), everybody(S).map((to) => mailJob(to, "agenda-changed", id, n)));
    for (const who of Object.keys(S.letters[id] ?? {})) mail(S, who, "letter-void", id, n);
    delete S.letters[id];
    S.room++;
  } else if (["agenda", "passed", "rejected", "dead"].includes(m.status))
    mail(S, m.by, "change-too-late", id, JSON.stringify(text));
}

// ---------------------------------------------------------------- the meeting

function closeSitting(S, now) {
  const first = sittingNo(S) === 1;
  S.votes = {};
  S.last = {};
  for (const m of Object.values(S.members)) {
    delete m.present;
    delete m.arrived;
  }
  S.room++;
  for (const m of Object.values(S.motions)) if (m.status === "withdrawn") m.status = "dead";
  const left = standing(S);
  if (first && left.length) {
    S.meeting.phase = "closed1";
    mailAll(S, "second-invitation", null, "g", { motions: left });
  } else {
    S.meeting.phase = "over";
    for (const id of left) S.motions[id].status = "dead";
  }
  // results of a record that was never signed go into this one
  const carried = S.minutes && !S.minutes.signed ? S.minutes.results : [];
  const no = first ? 1 : 2;
  S.minutes = { no, results: [...carried, ...S.results], corrections: [], signed: false, asked: now, asks: 1 };
  S.results = [];
  job(S, `minutes:${no}`, { op: "documents.make", input: { kind: "minutes", about: null, data: { results: S.minutes.results } } }, [
    { id: `sign-minutes:${++S.n}`, call: { op: "office.task", input: { kind: "sign-minutes", member: null, about: null, data: {} } } },
  ]);
}

function closeVote(S, id) {
  const vote = S.votes[id];
  const m = S.motions[id];
  delete S.votes[id];
  S.last[id] = vote.ballots;
  if (!quorum(S, id)) return tell(S, `no-quorum:close:${id}:${vote.no}`, "no-quorum", id);
  const count = { yes: 0, no: 0, abstain: 0 };
  for (const [voter, b] of Object.entries(vote.ballots)) if (!hasLeft(S, voter)) count[b.choice]++;
  for (const [voter, choice] of Object.entries(S.letters[id] ?? {}))
    if (hasVote(S, voter) && letterAwake(S, id, voter) && !vote.ballots[voter]) count[choice]++;
  const cast = count.yes + count.no;
  const passed = m.changesArticles ? cast > 0 && count.yes * 4 >= cast * 3 : count.yes > count.no;
  m.status = passed ? "passed" : "rejected";
  S.results.push({ motion: id, passed });
  const data = { ...count, passed };
  job(S, `result:${id}`, { op: "documents.make", input: { kind: "result", about: id, data } }, [
    { id: `hall:result:${id}`, call: { op: "hall.tell", input: { kind: "result", about: id, data } } },
  ]);
  if (passed && m.responsible) {
    S.tasks[id] = { responsible: m.responsible, done: !!S.done[id] };
    findResponsible(S, id);
  }
}

// ---------------------------------------------------------------- the reports

const on = {
  "member.joined"(S, { member: id, name, email }) {
    const m = member(S, id);
    if (m.joined || m.left) return;
    Object.assign(m, { joined: true, name, email: email ?? null, late: !!S.meeting?.invited });
    S.room++;
    if (!S.meeting?.invited || isOver(S)) return;
    mail(S, id, "invitation", null, "g");
    if (sittingNo(S) === 2) mail(S, id, "second-invitation", null, "g", { motions: standing(S) });
  },

  "fee.paid"(S, { member: id }) {
    const m = member(S, id);
    if (m.paid || m.left) return;
    m.paid = true;
    S.room++;
  },

  "member.left"(S, { member: id }) {
    const m = member(S, id);
    if (m.left) return;
    m.left = true;
    delete m.present;
    S.room++;
    delete S.proxies[id];
    for (const [giver, holder] of Object.entries(S.proxies)) {
      if (holder !== id) continue;
      delete S.proxies[giver];
      if (S.meeting?.phase !== "open2" && !isOver(S)) mail(S, giver, "proxy-void", null, ++S.n);
    }
    for (const [motion, x] of Object.entries(S.motions)) if (x.by === id) withdraw(S, motion);
    for (const motion of Object.keys(S.tasks)) findResponsible(S, motion);
  },

  "mail.returned"(S, { member: id }) {
    if (!isMember(S, id) || S.members[id].telephoned) return;
    S.members[id].telephoned = true;
    office(S, `telephone:${id}`, "telephone", id, null);
  },

  "meeting.called"(S, { meeting, date }) {
    if (S.meeting) return;
    S.meeting = { id: meeting, date, phase: "called", invited: false, reminded: false };
    for (const [id, m] of Object.entries(S.motions)) if (m.status === "draft" && isLate(S, m.received)) makeLate(S, id);
  },

  "motion.sent"(S, p, now) {
    const { motion: id, by, title, text, changesArticles, about, responsible } = p;
    if (S.motions[id]) return;
    const early = S.early[id] ?? [];
    delete S.early[id];
    const m = (S.motions[id] = {
      by, title, text, changesArticles: !!changesArticles, about: about ?? null, responsible: responsible ?? null,
      received: now, status: "draft", supporters: [],
    });
    for (const e of early) {
      if (e.type === "motion.supported" && !m.supporters.includes(e.by)) m.supporters.push(e.by);
      if (e.type === "motion.changed" && e.by === by) m.text = e.text;
    }
    if (hasLeft(S, by) || early.some((e) => e.type === "motion.withdrawn" && e.by === by)) m.status = "dropped";
    else if (isLate(S, now)) makeLate(S, id);
  },

  "motion.supported"(S, { motion: id, by }) {
    if (hasLeft(S, by)) return;
    const m = S.motions[id];
    if (!m) return void (S.early[id] ??= []).push({ type: "motion.supported", by });
    if (by !== m.by && ["draft", "agenda", "withdrawn"].includes(m.status) && !m.supporters.includes(by))
      m.supporters.push(by);
  },

  "motion.changed"(S, { motion: id, by, text }, now) {
    const m = S.motions[id];
    if (!m) return void (S.early[id] ??= []).push({ type: "motion.changed", by, text });
    if (by === m.by) change(S, id, text, now);
  },

  "motion.withdrawn"(S, { motion: id, by }) {
    const m = S.motions[id];
    if (!m) return void (S.early[id] ??= []).push({ type: "motion.withdrawn", by });
    if (by === m.by && !isOpen(S) && !isOver(S)) withdraw(S, id);
  },

  "motion.takenOver"(S, { motion: id, by }) {
    const m = S.motions[id];
    if (m?.status !== "withdrawn" || isOpen(S) || isOver(S)) return;
    if (!m.supporters.includes(by) || !isMember(S, by)) return;
    m.by = by;
    m.supporters = m.supporters.filter((s) => s !== by);
    m.status = "agenda";
    mailAll(S, "motion-stands", id, ++S.n);
  },

  "attendance.said"(S, { member: id, coming }) {
    if (!hasLeft(S, id)) member(S, id).coming = !!coming;
  },

  "proxy.given"(S, { from, to }, now) {
    if (!isMember(S, from) || S.proxies[from] === to) return;
    const held = Object.entries(S.proxies).filter(([giver, holder]) => holder === to && giver !== from).length;
    const tooLate = isOpen(S) || isOver(S) || (S.meeting && now > due(S) - 48 * HOUR);
    if (tooLate || S.members[from].late || from === to || !isMember(S, to) || held >= 2)
      return mail(S, from, "proxy-refused", null, `${to}:${sittingNo(S)}`);
    S.proxies[from] = to;
    for (const letters of Object.values(S.letters)) delete letters[from];
    S.room++;
    mail(S, from, "proxy-accepted", null, ++S.n);
  },

  "proxy.takenBack"(S, { from }) {
    if (isOpen(S) || isOver(S) || !S.proxies[from]) return;
    delete S.proxies[from];
    S.room++;
  },

  "letter.vote"(S, { member: who, motion: id, choice }, now) {
    if (!isMember(S, who) || !["yes", "no", "abstain"].includes(choice)) return;
    // the letter we already hold, reported again
    if (S.letters[id]?.[who] === choice) return;
    // (a motion is on the agenda only once the invitation is out)
    const why =
      S.motions[id]?.status !== "agenda" ? "agenda"
      : isOpen(S) || now > due(S) - 48 * HOUR ? "too-late"
      : S.members[who].late ? "joined-late"
      : S.motions[id].about === who ? "about"
      : S.proxies[who] ? "proxy"
      : null;
    if (why) return mail(S, who, "letter-refused", id, `${choice}:${why}:${sittingNo(S)}`);
    (S.letters[id] ??= {})[who] = choice;
    S.room++;
    mail(S, who, "letter-accepted", id, ++S.n);
  },

  "meeting.opened"(S, _, now) {
    const phase = S.meeting?.phase;
    if ((phase !== "called" && phase !== "closed1") || now < due(S) - DAY) return;
    S.meeting.phase = phase === "called" ? "open1" : "open2";
    for (const m of Object.values(S.motions)) if (m.status === "withdrawn") m.status = "dead";
  },

  "meeting.closed"(S, _, now) {
    if (!S.meeting || isOver(S)) return;
    if (isOpen(S) || now >= due(S)) closeSitting(S, now);
  },

  "member.arrived"(S, { member: id }, now) {
    if (!S.meeting || isOver(S) || (!isOpen(S) && now < due(S) - DAY)) return;
    if (!isMember(S, id) || S.members[id].present) return;
    Object.assign(S.members[id], { present: true, arrived: true });
    S.room++;
  },

  "member.wentHome"(S, { member: id }) {
    if (!S.members[id]?.present) return;
    delete S.members[id].present;
    S.room++;
  },

  "vote.opened"(S, { motion: id }) {
    if (!isOpen(S) || S.motions[id]?.status !== "agenda" || S.votes[id]) return;
    // the same report again, with nothing changed in the room, is not told again
    if (!quorum(S, id)) return tell(S, `no-quorum:open:${id}:${sittingNo(S)}:${S.room}`, "no-quorum", id);
    S.votes[id] = { no: ++S.n, ballots: {} };
  },

  "ballot.cast"(S, p) {
    const { motion: id, by, choice } = p;
    const voter = p.for;
    const vote = S.votes[id];
    const same = (b) => b?.by === by && b.choice === choice;
    if (same(vote ? vote.ballots[voter] : S.last[id]?.[voter])) return;
    const ok =
      vote &&
      ["yes", "no", "abstain"].includes(choice) &&
      inRoom(S, by) &&
      (voter === by || proxyAwake(S, voter, by)) &&
      hasVote(S, voter) &&
      !vote.ballots[voter] &&
      S.motions[id].about !== voter;
    if (ok) vote.ballots[voter] = { by, choice };
    else tell(S, `ballot-refused:${id}:${by}:${voter}:${choice}:${vote?.no ?? "-"}`, "ballot-refused", id, { by, for: voter });
  },

  "vote.closed"(S, { motion: id }) {
    if (isOpen(S) && S.votes[id]) closeVote(S, id);
  },

  "minutes.corrected"(S, { text }, now) {
    const m = S.minutes;
    if (!m || m.signed || m.corrections.includes(text)) return;
    m.corrections.push(text);
    m.asked = now; // the chair is asked anew: the 14 days start over
    const n = ++S.n;
    job(S, `minutes:${n}`, { op: "documents.make", input: { kind: "minutes", about: null, data: { results: m.results, text } } }, [
      { id: `sign-minutes:${n}`, call: { op: "office.task", input: { kind: "sign-minutes", member: null, about: null, data: {} } } },
    ]);
  },

  "minutes.signed"(S, _, now) {
    const m = S.minutes;
    if (!m || m.signed) return;
    m.signed = true;
    mailAll(S, "minutes", null, m.no);
    for (const { motion, passed } of m.results) {
      const t = S.tasks[motion];
      if (!passed || !t || t.done || t.told !== undefined || !isMember(S, t.responsible)) continue;
      t.told = now;
      mail(S, t.responsible, "your-task", motion, "once");
    }
  },

  "task.done"(S, { motion }) {
    S.done[motion] = true;
    if (S.tasks[motion]) S.tasks[motion].done = true;
  },
};

function take(S, event, now) {
  passTime(S, now);
  if (event && Object.hasOwn(on, event.type)) {
    on[event.type](S, event.payload, now);
    passTime(S, now);
  }
}

// ---------------------------------------------------------------- the scripts

// One thing outside. It looks again, just before, whether it is still wanted.
async function act(env, { op, input }, key) {
  const S = load(env.db);
  if (op === "documents.make" && input.kind !== "result" && S.latest[input.kind] !== key) return;
  if (op === "mail") {
    if (!isMember(S, input.to)) return;
    if (input.kind === "task-overdue" && S.done[input.about]) return;
    if (S.members[input.to].email) return env.call("mail.send", input, key);
    const { to, kind, about, data } = input;
    return env.call("office.task", { kind: "letter", member: to, about, data: { ...data, kind } }, key);
  }
  if (op === "office.task" && input.kind === "telephone" && !isMember(S, input.member)) return;
  if (op === "office.task" && input.kind === "sign-minutes" && S.minutes?.signed) return;
  if (op === "office.task" && input.kind === "find-responsible" && S.done[input.about]) return;
  return env.call(op, input, key);
}

export const scripts = {
  async assembly(first, step, env) {
    let event = first;
    for (let n = 1; ; n++) {
      const next = await step.do("take", async () => {
        const S = load(env.db);
        if (S.seq < n) {
          S.seq = n;
          S.outbox = [];
          take(S, event, event ? event.at : env.now());
          env.db.put("assembly", "record", S);
        }
        for (const j of S.outbox) await env.emit("post", j, j.id);
        return dates(S)[0]?.at ?? null;
      });
      event = await step.waitForEvent("report", next === null ? {} : { until: next });
    }
  },

  async post(event, step, env) {
    const { id, call, then } = event.payload;
    // never given up: after the runner's tries it rests and goes on
    for (;;) {
      try {
        await step.do("act", async () => void (await act(env, call, id)));
        break;
      } catch {
        await step.sleep("rest", "1 hour");
      }
    }
    if (then)
      await step.do("then", async () => {
        for (const j of then) await env.emit("post", j, j.id);
      });
  },
};

export function route(event) {
  if (event.type === "post") return [{ script: "post", id: event.payload.id, start: true }];
  return [{ script: "assembly", id: "general", start: true }];
}
