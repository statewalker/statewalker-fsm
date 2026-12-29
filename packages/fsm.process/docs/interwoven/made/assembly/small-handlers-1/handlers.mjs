// handlers.mjs — the general assembly of Tarn Hollow Community Energy.
//
// Design
// - Every event is applied in one synchronous step: its state changes and the
//   outbox rows it needs (mails, office tasks, documents, hall messages and
//   timers) are written together. Then the outbox is flushed in order.
// - A flush calls the outside world with a key per act; the host answers a
//   repeated key with the first answer, so any flush may be repeated safely.
// - A redelivered event (same event.id) is not applied twice; it only flushes.
// - Duplicate reports of the same fact are recognised by their content.

export const on = {};

const DAY = 864e5;
const MEETING = "A"; // there is one general assembly
const SIGN_CHASE = 14 * DAY;
const OVERDUE = 60 * DAY;

const isOpen = (phase) => phase === "open1" || phase === "open2";
const windowOpen = (phase) => phase === "none" || phase === "between";
const dayOf = (t) => Math.floor(t / DAY);
const bySent = (a, b) => a.sentAt - b.sentAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// ---------------------------------------------------------------- rows

function meetingOf(db) {
  return (
    db.get("meeting", MEETING) ?? {
      phase: "none", // none | open1 | between | open2 | over
      date: null,
      invited: false,
      hasSecond: false,
      agendaSeq: 0,
      lastClosed: null,
    }
  );
}
const saveMeeting = (db, meeting) => db.put("meeting", MEETING, meeting);

function blankMember(id) {
  return {
    id,
    name: null,
    email: null,
    active: false,
    left: false,
    spell: 0, // how many times they have joined
    paid: false,
    voter: false, // was a member when the first invitation went out
    telephoned: false,
    present: false,
    arrivedDay: null,
    proxyN: 0,
  };
}
const memberRow = (db, id) => db.get("member", id) ?? blankMember(id);
const isActive = (db, id) => db.get("member", id)?.active === true;
const isGone = (db, id) => db.get("member", id)?.left === true;
const eligible = (m) => !!m && m.active && m.voter && m.paid;
const activeMembers = (db) => db.find("member", (m) => m.active);
const isPresent = (db, id) => {
  const m = db.get("member", id);
  return !!m && m.active && m.present;
};
// A proxy sleeps while its giver is there, and for the rest of the day they arrived.
const asleep = (m, t) => !!m && (m.present || m.arrivedDay === dayOf(t));

// ---------------------------------------------------------------- outbox

function notify(db, member, kind, about, data, tag) {
  const key = ["mail", kind, about ?? "-", tag ?? "-", member].join("|");
  db.put("outbox", key, { key, member, mail: { kind, about: about ?? null, data: data ?? {} } });
}
function order(db, key, op, input, member = null) {
  db.put("outbox", key, { key, member, op, input });
}
function timer(db, id, at, type, payload) {
  const key = `timer|${id}`;
  db.put("outbox", key, { key, member: null, timer: { id, at, type, payload } });
}
function untimer(db, id) {
  const key = `timer|${id}`;
  db.put("outbox", key, { key, member: null, timer: { id, cancel: true } });
}

async function flush(ctx) {
  const { db } = ctx;
  for (const row of db.find("outbox")) {
    const m = row.member ? db.get("member", row.member) : undefined;
    if (m?.left) {
      // a member who has left gets nothing more
      db.delete("outbox", row.id);
      continue;
    }
    if (row.timer) {
      if (row.timer.cancel) ctx.cancelLater(row.timer.id);
      else ctx.later(row.timer.id, row.timer.at, row.timer.type, row.timer.payload);
    } else if (row.mail) {
      const { kind, about, data } = row.mail;
      if (m && !m.email) {
        await ctx.call(
          "office.task",
          { kind: "letter", member: row.member, about, data: { kind, ...data } },
          row.key,
        );
      } else {
        await ctx.call("mail.send", { to: row.member, kind, about, data }, row.key);
      }
    } else {
      await ctx.call(row.op, row.input, row.key);
    }
    db.delete("outbox", row.id);
  }
}

function event(type, apply) {
  on[type] = async (ev, ctx) => {
    if (!ctx.db.get("seen", ev.id)) {
      ctx.db.put("seen", ev.id, { type });
      apply(ev.payload ?? {}, ctx);
    }
    await flush(ctx);
  };
}

// ---------------------------------------------------------------- shared rules

// Withdraw a motion that is pending or standing (the maker left, or the maker withdrew).
function withdraw(db, mo) {
  if (mo.status === "pending") {
    db.put("motion", mo.id, { ...mo, status: "withdrawn", invited: false });
    return;
  }
  const gen = mo.gen + 1;
  const status = windowOpen(meetingOf(db).phase) ? "withdrawn" : "dead";
  db.put("motion", mo.id, { ...mo, status, invited: true, gen });
  for (const m of activeMembers(db)) notify(db, m.id, "motion-withdrawn", mo.id, {}, `${gen}`);
}

// Find a responsible person for a passed motion who has left.
function settleTask(db, id) {
  const mo = db.get("motion", id);
  if (!mo || !mo.passed || mo.taskDone || mo.findSent || !isGone(db, mo.responsible)) return;
  db.put("motion", id, { ...mo, findSent: true });
  order(db, `office|find|${id}`, "office.task", {
    kind: "find-responsible",
    member: null,
    about: id,
    data: {},
  });
}

// Proxies whose holder has left are voided, when a meeting is still to open.
function sweepVoid(db) {
  const meeting = meetingOf(db);
  const next = meeting.phase === "none" || (meeting.phase === "between" && meeting.hasSecond);
  if (!next) return;
  for (const px of db.find("proxy", (r) => isGone(db, r.to))) {
    db.delete("proxy", px.from);
    if (!isGone(db, px.from)) notify(db, px.from, "proxy-void", null, {}, `${px.n}`);
  }
}

function remakeAgenda(db, meeting) {
  const motions = db
    .find("motion", (x) => x.status === "stands")
    .sort(bySent)
    .map((x) => x.id);
  order(db, `doc|agenda|${meeting.agendaSeq}`, "documents.make", {
    kind: "agenda",
    about: null,
    data: { motions },
  });
  saveMeeting(db, { ...meeting, agendaSeq: meeting.agendaSeq + 1 });
}

function quorumNow(db, t) {
  const voters = db.find("member", (m) => eligible(m));
  let count = 0;
  for (const v of voters) {
    if (v.present) {
      count++;
      continue;
    }
    const px = db.get("proxy", v.id);
    if (!px) continue;
    const holder = db.get("member", px.to);
    if (holder?.active && holder.present && !asleep(v, t)) count++;
  }
  return 3 * count >= voters.length;
}

// Only the first meeting needs a quorum.
const needsQuorum = (meeting) => meeting.phase === "open1";

// A proxy may be given until 48 hours before the meeting it is for.
function proxyTimely(meeting, t) {
  if (meeting.date == null) return meeting.phase === "none";
  if (meeting.phase === "none") return t <= meeting.date - 2 * DAY;
  if (meeting.phase === "between" && meeting.hasSecond) {
    return t <= meeting.date + 14 * DAY - 2 * DAY;
  }
  return false;
}

// The holder of the proxy is in the room and the proxy is awake.
function holdsAwake(db, t, holder, giver) {
  const px = db.get("proxy", giver);
  return !!px && px.to === holder && !asleep(db.get("member", giver), t);
}

function closeMinutes(db, n, t) {
  const results = db
    .find("motion", (x) => x.status === "decided" && x.decidedIn === n)
    .sort(bySent)
    .map((x) => ({ motion: x.id, passed: x.passed }));
  db.put("minutes", String(n), { id: String(n), n, version: 1, asks: 1, signed: false, results });
  order(db, `doc|minutes|${n}|1`, "documents.make", {
    kind: "minutes",
    about: null,
    data: { results },
  });
  order(db, `office|sign|${n}|1`, "office.task", {
    kind: "sign-minutes",
    member: null,
    about: null,
    data: {},
  });
  timer(db, `sign:${n}`, t + SIGN_CHASE, "minutes.chase", { n });
}

// ---------------------------------------------------------------- members

event("member.joined", (p, { db }) => {
  const id = p.member;
  const m = memberRow(db, id);
  if (m.active) {
    db.put("member", id, { ...m, name: p.name ?? m.name, email: p.email ?? null });
    return;
  }
  const next = {
    ...m,
    name: p.name ?? null,
    email: p.email ?? null,
    active: true,
    left: false,
    voter: false,
    present: false,
    spell: m.spell + 1,
  };
  db.put("member", id, next);
  // Whoever joins after the invitation gets it at once, but has no vote.
  if (meetingOf(db).invited) notify(db, id, "invitation", null, {}, `${next.spell}`);
});

event("member.left", (p, { db }) => {
  const id = p.member;
  const m = db.get("member", id);
  if (!m || !m.active) return;
  db.put("member", id, { ...m, active: false, left: true, present: false });
  db.delete("proxy", id); // their own proxy no longer counts
  for (const mo of db.find(
    "motion",
    (x) => x.by === id && (x.status === "pending" || x.status === "stands"),
  )) {
    withdraw(db, mo);
  }
  sweepVoid(db);
  for (const mo of db.find("motion", (x) => x.responsible === id)) settleTask(db, mo.id);
});

event("fee.paid", (p, { db }) => {
  const m = memberRow(db, p.member);
  if (!m.paid) db.put("member", m.id, { ...m, paid: true });
});

event("member.arrived", (p, { db, now }) => {
  const m = memberRow(db, p.member);
  db.put("member", m.id, { ...m, present: true, arrivedDay: dayOf(now()) });
});

event("member.wentHome", (p, { db }) => {
  const m = db.get("member", p.member);
  if (m?.present) db.put("member", m.id, { ...m, present: false });
});

event("mail.returned", (p, { db }) => {
  const m = db.get("member", p.member);
  if (!m || m.telephoned) return;
  db.put("member", m.id, { ...m, telephoned: true });
  order(db, `office|telephone|${m.id}`, "office.task", {
    kind: "telephone",
    member: m.id,
    about: null,
    data: {},
  }, m.id);
});

event("attendance.said", (p, { db }) => {
  db.put("attendance", p.member, { coming: !!p.coming });
});

// ---------------------------------------------------------------- the meeting

event("meeting.called", (p, { db, now }) => {
  const meeting = meetingOf(db);
  if (meeting.date != null) return;
  meeting.date = Number(p.date);
  saveMeeting(db, meeting);
  timer(db, "invite", Math.max(now(), meeting.date - 21 * DAY), "invitation.due", {});
  timer(db, "reminder", Math.max(now(), meeting.date - 7 * DAY), "reminder.due", {});
});

// Exactly 21 days before the first meeting: fix the agenda and invite everyone.
event("invitation.due", (p, { db }) => {
  const meeting = meetingOf(db);
  if (meeting.invited || meeting.date == null) return;
  for (const mo of db.find("motion", (x) => x.status === "pending").sort(bySent)) {
    const supporters = db.find(
      "support",
      (s) => s.motion === mo.id && s.by !== mo.by && isActive(db, s.by),
    ).length;
    if (supporters >= 2) {
      db.put("motion", mo.id, { ...mo, status: "stands", invited: true });
    } else {
      db.put("motion", mo.id, { ...mo, status: "unsupported" });
      notify(db, mo.by, "motion-unsupported", mo.id, {}, "");
    }
  }
  remakeAgenda(db, { ...meeting, invited: true });
  for (const m of activeMembers(db)) {
    db.put("member", m.id, { ...m, voter: true });
    notify(db, m.id, "invitation", null, {}, `${m.spell}`);
  }
});

// Seven days before the first meeting.
event("reminder.due", (p, { db }) => {
  for (const m of db.find("member", (x) => eligible(x))) {
    if (db.get("attendance", m.id) || db.get("proxy", m.id)) continue;
    notify(db, m.id, "reminder", null, {}, "g1");
  }
});

event("meeting.opened", (p, { db }) => {
  const meeting = meetingOf(db);
  if (meeting.phase === "none") meeting.phase = "open1";
  else if (meeting.phase === "between" && meeting.hasSecond) meeting.phase = "open2";
  else return;
  saveMeeting(db, meeting);
  // Withdrawn motions nobody took over are dead once the meeting opens.
  for (const mo of db.find("motion", (x) => x.status === "withdrawn" && x.invited)) {
    db.put("motion", mo.id, { ...mo, status: "dead" });
  }
});

event("meeting.closed", (p, { db, now }) => {
  const meeting = meetingOf(db);
  if (!isOpen(meeting.phase)) return;
  for (const m of db.find("member", (x) => x.present)) {
    db.put("member", m.id, { ...m, present: false });
  }
  if (meeting.phase === "open1") {
    meeting.lastClosed = 1;
    const left = db.find("motion", (x) => x.status === "stands").sort(bySent);
    meeting.hasSecond = left.length > 0;
    meeting.phase = meeting.hasSecond ? "between" : "over";
    saveMeeting(db, meeting);
    if (meeting.hasSecond) {
      const motions = left.map((x) => x.id);
      for (const m of activeMembers(db)) {
        notify(db, m.id, "second-invitation", null, { motions }, "2");
      }
    }
    sweepVoid(db);
    closeMinutes(db, 1, now());
  } else {
    meeting.lastClosed = 2;
    for (const x of db.find("motion", (y) => y.status === "stands")) {
      db.put("motion", x.id, { ...x, status: "dead" });
    }
    meeting.phase = "over";
    saveMeeting(db, meeting);
    closeMinutes(db, 2, now());
  }
});

// ---------------------------------------------------------------- motions

event("motion.sent", (p, { db, now }) => {
  if (db.get("motion", p.motion)) return;
  const t = now();
  const meeting = meetingOf(db);
  const mo = {
    id: p.motion,
    by: p.by,
    title: p.title ?? null,
    text: p.text ?? "",
    changesArticles: !!p.changesArticles,
    about: p.about ?? null,
    responsible: p.responsible ?? null,
    sentAt: t,
    status: "pending",
    invited: false,
    gen: 0,
    changes: 0,
    refusals: 0,
    passed: false,
    decidedIn: null,
    taskSent: false,
    taskDone: false,
    findSent: false,
    overdueSent: false,
    session: 0,
    attempts: 0,
    openSession: false,
  };
  if (meeting.date != null && t > meeting.date - 28 * DAY) {
    mo.status = "late";
    db.put("motion", mo.id, mo);
    notify(db, mo.by, "motion-late", mo.id, {}, "");
    return;
  }
  if (isGone(db, mo.by)) mo.status = "withdrawn"; // its maker has left
  db.put("motion", mo.id, mo);
});

event("motion.supported", (p, { db }) => {
  const id = `${p.motion}|${p.by}`;
  if (!db.get("support", id)) db.put("support", id, { motion: p.motion, by: p.by });
});

event("motion.changed", (p, { db, now }) => {
  const mo = db.get("motion", p.motion);
  if (!mo || p.by !== mo.by || p.text === mo.text) return;
  if (mo.status === "pending") {
    db.put("motion", mo.id, { ...mo, text: p.text });
    return;
  }
  if (mo.status !== "stands" && mo.status !== "decided") return;
  const meeting = meetingOf(db);
  if (now() > meeting.date - 15 * DAY) {
    const refusals = mo.refusals + 1;
    db.put("motion", mo.id, { ...mo, refusals });
    notify(db, mo.by, "change-too-late", mo.id, {}, `${refusals}`);
    return;
  }
  const changes = mo.changes + 1;
  db.put("motion", mo.id, { ...mo, text: p.text, changes });
  remakeAgenda(db, meetingOf(db));
  for (const m of activeMembers(db)) notify(db, m.id, "agenda-changed", mo.id, {}, `${changes}`);
});

event("motion.withdrawn", (p, { db }) => {
  const mo = db.get("motion", p.motion);
  if (!mo || p.by !== mo.by) return;
  const phase = meetingOf(db).phase;
  if (mo.status === "pending" || (mo.status === "stands" && windowOpen(phase))) withdraw(db, mo);
});

event("motion.takenOver", (p, { db }) => {
  const mo = db.get("motion", p.motion);
  if (!mo || mo.status !== "withdrawn" || !mo.invited) return;
  if (!windowOpen(meetingOf(db).phase)) return;
  if (p.by === mo.by || !db.get("support", `${mo.id}|${p.by}`) || !isActive(db, p.by)) return;
  const gen = mo.gen + 1;
  db.put("motion", mo.id, { ...mo, by: p.by, status: "stands", gen });
  for (const m of activeMembers(db)) notify(db, m.id, "motion-stands", mo.id, {}, `${gen}`);
});

// ---------------------------------------------------------------- proxies

event("proxy.given", (p, { db, now }) => {
  const from = p.from;
  const to = p.to;
  const cur = db.get("proxy", from);
  if (cur && cur.to === to) return; // the same report again
  const ok =
    proxyTimely(meetingOf(db), now()) &&
    from !== to &&
    isActive(db, from) &&
    isActive(db, to) &&
    db.find("proxy", (r) => r.to === to && r.from !== from).length < 2;
  if (!ok) {
    notify(db, from, "proxy-refused", null, {}, `${to}`);
    return; // an older proxy stands
  }
  const giver = memberRow(db, from);
  const n = giver.proxyN + 1;
  db.put("member", from, { ...giver, proxyN: n });
  db.put("proxy", from, { from, to, n });
  notify(db, from, "proxy-accepted", null, {}, `${n}`);
});

event("proxy.takenBack", (p, { db }) => {
  if (isOpen(meetingOf(db).phase)) return;
  db.delete("proxy", p.from);
});

// ---------------------------------------------------------------- the vote

event("vote.opened", (p, { db, now }) => {
  const meeting = meetingOf(db);
  const mo = db.get("motion", p.motion);
  if (!isOpen(meeting.phase) || !mo || mo.status !== "stands" || mo.openSession) return;
  const attempts = mo.attempts + 1;
  if (needsQuorum(meeting) && !quorumNow(db, now())) {
    db.put("motion", mo.id, { ...mo, attempts });
    order(db, `hall|noq|${mo.id}|open|${attempts}`, "hall.tell", {
      kind: "no-quorum",
      about: mo.id,
      data: {},
    });
    return;
  }
  db.put("motion", mo.id, { ...mo, attempts, openSession: true, session: mo.session + 1 });
});

event("ballot.cast", (p, { db, now }) => {
  if (!["yes", "no", "abstain"].includes(p.choice)) return;
  const meeting = meetingOf(db);
  const mo = db.get("motion", p.motion);
  const by = p.by;
  const voter = p.for;
  const sess = mo ? mo.session : 0;
  let reason = null;
  if (!mo || !mo.openSession || mo.status !== "stands" || !isOpen(meeting.phase)) {
    reason = "closed";
  } else if (!isPresent(db, by)) {
    reason = "not-in-room";
  } else if (voter !== by && !holdsAwake(db, now(), by, voter)) {
    reason = "no-proxy";
  } else if (!eligible(db.get("member", voter))) {
    reason = "no-vote";
  } else if (mo.about === voter) {
    reason = "about";
  } else if (db.get("ballot", `${mo.id}|${sess}|${voter}`)) {
    reason = "already";
  }
  if (reason) {
    order(db, `hall|bref|${p.motion}|${sess}|${by}|${voter}|${reason}`, "hall.tell", {
      kind: "ballot-refused",
      about: p.motion,
      data: { by, for: voter },
    });
    return;
  }
  db.put("ballot", `${mo.id}|${sess}|${voter}`, {
    motion: mo.id,
    session: sess,
    voter,
    by,
    choice: p.choice,
  });
});

event("vote.closed", (p, { db, now }) => {
  const meeting = meetingOf(db);
  const mo = db.get("motion", p.motion);
  if (!mo || !mo.openSession) return;
  if (!isOpen(meeting.phase) || mo.status !== "stands") {
    db.put("motion", mo.id, { ...mo, openSession: false });
    return;
  }
  const sess = mo.session;
  if (needsQuorum(meeting) && !quorumNow(db, now())) {
    db.put("motion", mo.id, { ...mo, openSession: false });
    order(db, `hall|noq|${mo.id}|close|${sess}`, "hall.tell", {
      kind: "no-quorum",
      about: mo.id,
      data: {},
    });
    return;
  }
  const ballots = db.find("ballot", (b) => b.motion === mo.id && b.session === sess);
  const tally = (c) => ballots.filter((b) => b.choice === c).length;
  const yes = tally("yes");
  const no = tally("no");
  const abstain = tally("abstain");
  const passed = mo.changesArticles ? yes >= 1 && 4 * yes >= 3 * (yes + no) : yes > no;
  const decidedIn = meeting.phase === "open1" ? 1 : 2;
  db.put("motion", mo.id, {
    ...mo,
    openSession: false,
    status: "decided",
    passed,
    decidedIn,
  });
  const data = { yes, no, abstain, passed };
  order(db, `doc|result|${mo.id}`, "documents.make", { kind: "result", about: mo.id, data });
  order(db, `hall|result|${mo.id}`, "hall.tell", { kind: "result", about: mo.id, data });
  settleTask(db, mo.id);
});

// ---------------------------------------------------------------- afterwards

event("minutes.corrected", (p, { db, now }) => {
  const n = meetingOf(db).lastClosed;
  if (n == null) return;
  const mr = db.get("minutes", String(n));
  if (!mr || mr.signed) return;
  const next = { ...mr, version: mr.version + 1, asks: mr.asks + 1 };
  db.put("minutes", String(n), next);
  order(db, `doc|minutes|${n}|${next.version}`, "documents.make", {
    kind: "minutes",
    about: null,
    data: { results: mr.results },
  });
  order(db, `office|sign|${n}|${next.asks}`, "office.task", {
    kind: "sign-minutes",
    member: null,
    about: null,
    data: {},
  });
  timer(db, `sign:${n}`, now() + SIGN_CHASE, "minutes.chase", { n });
});

event("minutes.signed", (p, { db, now }) => {
  const n = meetingOf(db).lastClosed;
  if (n == null) return;
  const mr = db.get("minutes", String(n));
  if (!mr || mr.signed) return;
  db.put("minutes", String(n), { ...mr, signed: true });
  untimer(db, `sign:${n}`);
  for (const m of activeMembers(db)) notify(db, m.id, "minutes", null, {}, `${n}`);
  for (const mo of db.find("motion", (x) => x.passed && x.decidedIn === n).sort(bySent)) {
    if (mo.taskDone || mo.taskSent) continue;
    if (isGone(db, mo.responsible)) {
      settleTask(db, mo.id);
      continue;
    }
    db.put("motion", mo.id, { ...mo, taskSent: true });
    notify(db, mo.responsible, "your-task", mo.id, {}, "");
    timer(db, `overdue:${mo.id}`, now() + OVERDUE, "task.overdue", { motion: mo.id });
  }
});

event("minutes.chase", (p, { db, now }) => {
  const mr = db.get("minutes", String(p.n));
  if (!mr || mr.signed) return;
  const asks = mr.asks + 1;
  db.put("minutes", String(p.n), { ...mr, asks });
  order(db, `office|sign|${p.n}|${asks}`, "office.task", {
    kind: "sign-minutes",
    member: null,
    about: null,
    data: {},
  });
  timer(db, `sign:${p.n}`, now() + SIGN_CHASE, "minutes.chase", { n: p.n });
});

event("task.done", (p, { db }) => {
  const mo = db.get("motion", p.motion);
  if (!mo || mo.taskDone) return;
  db.put("motion", mo.id, { ...mo, taskDone: true });
});

event("task.overdue", (p, { db }) => {
  const mo = db.get("motion", p.motion);
  if (!mo || !mo.taskSent || mo.taskDone || mo.overdueSent || isGone(db, mo.responsible)) return;
  db.put("motion", mo.id, { ...mo, overdueSent: true });
  notify(db, mo.responsible, "task-overdue", mo.id, {}, "");
});
