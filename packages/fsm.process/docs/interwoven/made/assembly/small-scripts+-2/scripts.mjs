// scripts.mjs: the general assembly of Tarn Hollow Community Energy (see source.md).
//
// Each report is applied once, in one step, to the tables (env.db). What must be sent is
// written in that same step (kept in the outbox), then sent one call per step under a key
// that names its reason, so a repeat of a call never sends twice. Timers are runs that sleep.

const DAY = 864e5;
const MEETING = "g"; // the one general assembly

const isOpen = (mt) => !!mt && (mt.phase === "sitting1" || mt.phase === "sitting2");
const SITTING_PHASES = ["invited", "sitting1", "gap", "sitting2"];

const memberOf = (db, id) => {
  const m = db.get("member", id);
  return m && !m.left ? m : undefined;
};
const isMember = (db, id) => !!memberOf(db, id);
const hasVote = (db, id) => {
  const m = memberOf(db, id);
  return !!m && !!m.fee && !!m.invited;
};
const meetingOf = (db) => db.get("meeting", MEETING);
const roomOf = (db, id) => !!db.get("presence", id)?.inRoom;
const sittingDate = (mt) => (mt.phase === "gap" || mt.phase === "sitting2" ? mt.second.date : mt.date);

// A proxy may be given until this moment (48 hours before the sitting it is for).
function proxyLimit(mt) {
  if (mt.phase === "called" || mt.phase === "invited" || mt.phase === "sitting1") return mt.date - 2 * DAY;
  if (mt.phase === "gap") return mt.second.date - 2 * DAY;
  return undefined;
}
// While a sitting may still follow, a proxy holder who leaves voids the proxy and the giver is told.
const sittingMayFollow = (mt) => ["called", "invited", "sitting1", "gap"].includes(mt.phase);

// Runs `make` once for this id; a repeat (after the machine stopped) gets the saved value.
function once(db, id, make) {
  const saved = db.get("outbox", id);
  if (saved) return saved.value;
  const value = make();
  db.put("outbox", id, { value });
  return value;
}

const ctx = (env) => ({ db: env.db, now: env.now(), fx: [] });

// ---- effects: each one is { name, op, input, key } or { name, emit } ----
function tell(c, member, kind, about, data, reason) {
  const m = memberOf(c.db, member);
  if (!m) return;
  const key = `${kind}|${member}|${about ?? ""}|${reason ?? ""}`;
  const d = data ?? {};
  if (m.email) {
    c.fx.push({ name: key, op: "mail.send", input: { to: member, kind, about: about ?? null, data: d }, key });
  } else {
    c.fx.push({
      name: key,
      op: "office.task",
      input: { kind: "letter", member, about: about ?? null, data: { kind, ...d } },
      key: `letter|${key}`,
    });
  }
}
function everyone(c, kind, about, data, reason) {
  for (const m of c.db.find("member", (x) => !x.left)) tell(c, m.id, kind, about, data, reason);
}
function hall(c, kind, about, data, key) {
  c.fx.push({ name: `hall|${key}`, op: "hall.tell", input: { kind, about: about ?? null, data: data ?? {} }, key: `hall|${key}` });
}
function doc(c, kind, about, data, key) {
  c.fx.push({ name: `doc|${key}`, op: "documents.make", input: { kind, about: about ?? null, data: data ?? {} }, key: `doc|${key}` });
}
function office(c, input, key) {
  c.fx.push({ name: `office|${key}`, op: "office.task", input, key: `office|${key}` });
}
function emit(c, type, payload, id) {
  c.fx.push({ name: `emit|${id}`, emit: { type, payload, id } });
}
async function send(step, env, fx) {
  for (const f of fx) {
    await step.do(f.name, async () => {
      if (f.emit) await env.emit(f.emit.type, f.emit.payload, f.emit.id);
      else await env.call(f.op, f.input, f.key);
      return true;
    });
  }
}

// ---- meeting rules ----
function agendaDoc(c, mt) {
  mt.agendaSeq = (mt.agendaSeq ?? 0) + 1;
  const motions = c.db.find("motion", (x) => x.status === "agenda").map((x) => x.id).sort();
  doc(c, "agenda", null, { motions }, `agenda|${mt.agendaSeq}`);
}

// The invitation goes out 21 days before: the agenda is made, the motions without two supporters are dropped.
function invite(c) {
  const mt = meetingOf(c.db);
  if (!mt || mt.phase !== "called" || c.now < mt.date - 21 * DAY) return;
  mt.phase = "invited";
  mt.invitedAt = c.now;
  for (const mo of c.db.find("motion", (x) => x.status === "draft")) {
    const support = mo.supporters.filter((s) => s !== mo.maker && isMember(c.db, s));
    if (support.length >= 2) {
      mo.status = "agenda";
      mo.onAgenda = true;
    } else {
      mo.status = "unsupported";
      tell(c, mo.maker, "motion-unsupported", mo.id, {}, mo.id);
    }
    c.db.put("motion", mo.id, mo);
  }
  for (const m of c.db.find("member", (x) => !x.left)) c.db.put("member", m.id, { ...m, invited: true });
  agendaDoc(c, mt);
  c.db.put("meeting", MEETING, mt);
  for (const m of c.db.find("member", (x) => !x.left)) tell(c, m.id, "invitation", null, {}, "invitation");
}

// Seven days before: those with a vote who have said neither yes nor no and have given no proxy.
function reminder(c) {
  const mt = meetingOf(c.db);
  if (!mt || mt.phase !== "invited") return;
  for (const m of c.db.find("member", (x) => !x.left && x.fee && x.invited)) {
    if (c.db.get("answer", m.id)) continue;
    if (c.db.get("proxy", m.id)?.status === "active") continue;
    tell(c, m.id, "reminder", null, {}, "reminder");
  }
}

// Withdrawal by the maker, or a maker who leaves (leaving also kills a motion while a sitting is open).
function withdraw(c, mo, leaving) {
  const mt = meetingOf(c.db);
  if (mo.status === "draft") {
    mo.status = "withdrawn";
    c.db.put("motion", mo.id, mo);
    return;
  }
  if (mo.status !== "agenda") return;
  if (isOpen(mt)) {
    if (!leaving) return;
    mo.status = "dead";
    mo.vote = null;
  } else {
    mo.status = "withdrawnPost";
  }
  mo.wseq = (mo.wseq ?? 0) + 1;
  c.db.put("motion", mo.id, mo);
  everyone(c, "motion-withdrawn", mo.id, {}, `mw|${mo.wseq}`);
}

function openSitting(c, n) {
  const mt = meetingOf(c.db);
  mt.phase = `sitting${n}`;
  mt.openings = n;
  for (const mo of c.db.find("motion", (x) => x.status === "withdrawnPost")) {
    mo.status = "dead";
    c.db.put("motion", mo.id, mo);
  }
  c.db.put("meeting", MEETING, mt);
}

// Quorum: a third of those with a vote are in the room, or have their proxy held by someone in the room.
// A giver who arrived today has no use for the proxy that day.
function quorum(db, mt) {
  const voters = db.find("member", (m) => !m.left && m.fee && m.invited);
  let n = 0;
  for (const v of voters) {
    if (roomOf(db, v.id)) {
      n++;
      continue;
    }
    const px = db.get("proxy", v.id);
    const sleeping = db.get("presence", v.id)?.arrived === mt.openings;
    if (px?.status === "active" && !sleeping && roomOf(db, px.holder)) n++;
  }
  return { n, total: voters.length, ok: n * 3 >= voters.length };
}

// Whether `holder` may cast the vote of `giver` now.
function proxyHeldBy(db, giver, holder, mt) {
  const px = db.get("proxy", giver);
  return !!px && px.status === "active" && px.holder === holder && db.get("presence", giver)?.arrived !== mt.openings;
}

// The sitting is over: open votes are void, withdrawn motions die, the record is made,
// and what is undecided goes to the second sitting (after the first) or dies (after the second).
function closeSitting(c, n) {
  const mt = meetingOf(c.db);
  mt.openings = n;
  mt.room = (mt.room ?? 0) + 1;
  for (const mo of c.db.find("motion", (x) => x.vote)) {
    mo.vote = null;
    c.db.put("motion", mo.id, mo);
  }
  for (const pr of c.db.find("presence", (x) => x.inRoom)) c.db.put("presence", pr.id, { ...pr, inRoom: false });
  for (const mo of c.db.find("motion", (x) => x.status === "withdrawnPost")) {
    mo.status = "dead";
    c.db.put("motion", mo.id, mo);
  }
  const left = c.db.find("motion", (x) => x.status === "agenda").map((x) => x.id).sort();
  const decided = c.db
    .find("motion", (x) => (x.status === "passed" || x.status === "lost") && x.decidedIn === n)
    .map((x) => ({ motion: x.id, passed: x.status === "passed" }));
  if (n === 1 && left.length) {
    mt.phase = "gap";
    mt.second = { date: mt.date + 14 * DAY, motions: left };
    for (const m of c.db.find("member", (x) => !x.left)) tell(c, m.id, "second-invitation", null, { motions: left }, "second");
  } else {
    for (const id of left) {
      const mo = c.db.get("motion", id);
      mo.status = "dead";
      c.db.put("motion", id, mo);
    }
    mt.phase = "over";
  }
  c.db.put("meeting", MEETING, mt);

  const prev = c.db.get("minutes", MEETING);
  const carried = prev && !prev.signed ? prev.results : [];
  const results = [...carried, ...decided];
  const version = (prev?.version ?? 0) + 1;
  c.db.put("minutes", MEETING, { id: MEETING, version, results, signed: false });
  doc(c, "minutes", null, { results }, `minutes|${version}`);
  emit(c, "minutes.due", { version }, `minutes.due|${version}`);
}

// ---- what each report does to the tables (and what it sends) ----
function stash(c, type, p) {
  const id = String(p.motion);
  const e = c.db.get("early", id) ?? { id, list: [] };
  e.list.push({ type, payload: p });
  c.db.put("early", id, e);
}

const H = {
  "member.joined"(c, p) {
    const id = String(p.member);
    if (c.db.get("member", id)) return; // already a member, or left for good
    const early = c.db.get("feeEarly", id);
    c.db.put("member", id, { id, name: p.name ?? null, email: p.email ?? null, left: false, fee: !!early, invited: false });
    c.db.delete("feeEarly", id);
    const mt = meetingOf(c.db);
    if (mt && SITTING_PHASES.includes(mt.phase)) {
      tell(c, id, "invitation", null, {}, "invitation");
      if (mt.phase === "gap" || mt.phase === "sitting2") tell(c, id, "second-invitation", null, { motions: mt.second.motions }, "second");
    }
  },

  "member.left"(c, p) {
    const id = String(p.member);
    const m = memberOf(c.db, id);
    if (!m) return;
    c.db.put("member", id, { ...m, left: true });
    const mt = meetingOf(c.db);
    if (roomOf(c.db, id)) {
      c.db.put("presence", id, { ...c.db.get("presence", id), inRoom: false });
      if (mt) {
        mt.room = (mt.room ?? 0) + 1;
        c.db.put("meeting", MEETING, mt);
      }
    }
    const own = c.db.get("proxy", id);
    if (own?.status === "active") c.db.put("proxy", id, { ...own, status: "ended" });
    for (const px of c.db.find("proxy", (x) => x.holder === id && x.status === "active")) {
      c.db.put("proxy", px.giver, { ...px, status: "void" });
      if (mt && sittingMayFollow(mt)) tell(c, px.giver, "proxy-void", null, {}, `void|${px.seq}`);
    }
    for (const mo of c.db.find("motion", (x) => x.maker === id)) withdraw(c, mo, true);
    for (const mo of c.db.find("motion", (x) => x.responsible === id && x.status === "passed")) {
      const t = c.db.get("task", mo.id);
      if (!t || t.done || t.orphaned) continue;
      c.db.put("task", mo.id, { ...t, orphaned: true });
      office(c, { kind: "find-responsible", member: null, about: mo.id, data: {} }, `find|${mo.id}`);
    }
  },

  "fee.paid"(c, p) {
    const id = String(p.member);
    const m = c.db.get("member", id);
    if (!m) {
      c.db.put("feeEarly", id, { id });
      return;
    }
    if (m.left || m.fee) return;
    c.db.put("member", id, { ...m, fee: true });
  },

  "mail.returned"(c, p) {
    const id = String(p.member);
    if (!isMember(c.db, id) || c.db.get("phone", id)) return;
    c.db.put("phone", id, { id });
    office(c, { kind: "telephone", member: id, about: null, data: {} }, `telephone|${id}`);
  },

  "attendance.said"(c, p) {
    const id = String(p.member);
    if (!isMember(c.db, id)) return;
    c.db.put("answer", id, { id, coming: !!p.coming });
  },

  "proxy.given"(c, p) {
    const giver = String(p.from);
    const holder = String(p.to);
    const g = memberOf(c.db, giver);
    if (!g) return;
    const mt = meetingOf(c.db);
    const cur = c.db.get("proxy", giver);
    if (cur?.status === "active" && cur.holder === holder) return; // reported again
    const limit = mt ? proxyLimit(mt) : undefined;
    const holds = c.db.find("proxy", (x) => x.holder === holder && x.status === "active" && x.giver !== giver).length;
    const ok =
      !!mt &&
      limit !== undefined &&
      c.now <= limit &&
      (!mt.invitedAt || g.invited) && // joined after the invitation: refused
      holder !== giver &&
      isMember(c.db, holder) &&
      holds < 2;
    const seq = (cur?.seq ?? 0) + 1;
    if (ok) {
      c.db.put("proxy", giver, { giver, holder, status: "active", seq });
      tell(c, giver, "proxy-accepted", null, {}, `accepted|${seq}`);
    } else {
      tell(c, giver, "proxy-refused", null, {}, `refused|${holder}|${seq}`);
    }
  },

  "proxy.takenBack"(c, p) {
    const giver = String(p.from);
    const cur = c.db.get("proxy", giver);
    const mt = meetingOf(c.db);
    if (!cur || cur.status !== "active" || !mt) return;
    if (!["called", "invited", "gap"].includes(mt.phase)) return; // it stays once the sitting opens
    c.db.put("proxy", giver, { ...cur, status: "ended" });
  },

  "motion.sent"(c, p) {
    const id = String(p.motion);
    if (c.db.get("motion", id)) return;
    const maker = String(p.by);
    if (!isMember(c.db, maker)) return;
    const mt = meetingOf(c.db);
    const late = !!mt && c.now > mt.date - 28 * DAY;
    c.db.put("motion", id, {
      id,
      maker,
      title: p.title ?? null,
      text: p.text ?? null,
      changesArticles: !!p.changesArticles,
      about: p.about ? String(p.about) : null,
      responsible: p.responsible ? String(p.responsible) : null,
      supporters: [],
      status: late ? "late" : "draft",
      sentAt: c.now,
      textVersion: 0,
      wseq: 0,
      voteSeq: 0,
      vote: null,
      prev: null,
      decidedIn: null,
    });
    if (late) tell(c, maker, "motion-late", id, {}, id);
    const early = c.db.get("early", id);
    c.db.delete("early", id);
    for (const e of early?.list ?? []) dispatch(c, e.type, e.payload);
  },

  "motion.supported"(c, p) {
    const id = String(p.motion);
    const mo = c.db.get("motion", id);
    if (!mo) return stash(c, "motion.supported", p);
    const by = String(p.by);
    if (mo.status !== "draft" || by === mo.maker || !isMember(c.db, by) || mo.supporters.includes(by)) return;
    mo.supporters.push(by);
    c.db.put("motion", id, mo);
  },

  "motion.changed"(c, p) {
    const id = String(p.motion);
    const mo = c.db.get("motion", id);
    if (!mo) return stash(c, "motion.changed", p);
    if (String(p.by) !== mo.maker || p.text === mo.text) return;
    const mt = meetingOf(c.db);
    const setText = () => {
      mo.text = p.text;
      mo.textVersion++;
      c.db.put("motion", id, mo);
    };
    if (mo.status === "draft") return setText();
    if (mo.status === "agenda" && mt && c.now <= mt.date - 15 * DAY) {
      setText();
      agendaDoc(c, mt);
      c.db.put("meeting", MEETING, mt);
      everyone(c, "agenda-changed", id, {}, `ac|${id}|${mo.textVersion}`);
      return;
    }
    const counted = mo.status === "agenda" || (mo.onAgenda && ["passed", "lost", "dead"].includes(mo.status));
    if (counted) tell(c, mo.maker, "change-too-late", id, {}, `${mo.textVersion}|${String(p.text)}`);
  },

  "motion.withdrawn"(c, p) {
    const id = String(p.motion);
    const mo = c.db.get("motion", id);
    if (!mo) return stash(c, "motion.withdrawn", p);
    if (String(p.by) !== mo.maker) return;
    withdraw(c, mo, false);
  },

  "motion.takenOver"(c, p) {
    const id = String(p.motion);
    const mo = c.db.get("motion", id);
    if (!mo) return stash(c, "motion.takenOver", p);
    const by = String(p.by);
    const mt = meetingOf(c.db);
    if (mo.status !== "withdrawnPost" || !mo.supporters.includes(by) || !isMember(c.db, by) || isOpen(mt)) return;
    mo.maker = by;
    mo.supporters = mo.supporters.filter((s) => s !== by);
    mo.status = "agenda";
    c.db.put("motion", id, mo);
    everyone(c, "motion-stands", id, {}, `ms|${mo.wseq}`);
  },

  "meeting.called"(c, p) {
    if (c.db.get("meeting", MEETING)) return; // one general assembly; a second call changes nothing
    const mt = { id: String(p.meeting), date: Number(p.date), phase: "called", openings: 0, room: 0, agendaSeq: 0, invitedAt: null, second: null };
    c.db.put("meeting", MEETING, mt);
    for (const mo of c.db.find("motion", (x) => x.status === "draft" && x.sentAt > mt.date - 28 * DAY)) {
      mo.status = "late";
      c.db.put("motion", mo.id, mo);
      tell(c, mo.maker, "motion-late", mo.id, {}, mo.id);
    }
    emit(c, "meeting.set", {}, `meeting.set|${MEETING}`);
  },

  "meeting.opened"(c) {
    invite(c);
    const mt = meetingOf(c.db);
    if (!mt) return;
    if (mt.phase === "invited" && c.now >= mt.date - DAY) openSitting(c, 1);
    else if (mt.phase === "gap" && c.now >= mt.second.date - DAY) openSitting(c, 2);
  },

  "meeting.closed"(c) {
    invite(c);
    const mt = meetingOf(c.db);
    if (!mt) return;
    if (mt.phase === "sitting1" || (mt.phase === "invited" && c.now >= mt.date)) closeSitting(c, 1);
    else if (mt.phase === "sitting2" || (mt.phase === "gap" && c.now >= mt.second.date)) closeSitting(c, 2);
  },

  "member.arrived"(c, p) {
    const id = String(p.member);
    const mt = meetingOf(c.db);
    if (!isMember(c.db, id) || !mt || roomOf(c.db, id)) return;
    const open = isOpen(mt);
    if (!open && (mt.phase === "called" || mt.phase === "over" || c.now < sittingDate(mt) - DAY)) return;
    c.db.put("presence", id, { id, inRoom: true, arrived: mt.openings + (open ? 0 : 1) });
    mt.room = (mt.room ?? 0) + 1;
    c.db.put("meeting", MEETING, mt);
  },

  "member.wentHome"(c, p) {
    const id = String(p.member);
    const mt = meetingOf(c.db);
    if (!mt || !roomOf(c.db, id)) return;
    c.db.put("presence", id, { ...c.db.get("presence", id), inRoom: false });
    mt.room = (mt.room ?? 0) + 1;
    c.db.put("meeting", MEETING, mt);
  },

  "vote.opened"(c, p) {
    const id = String(p.motion);
    const mt = meetingOf(c.db);
    const mo = c.db.get("motion", id);
    if (!mt || !mo || !isOpen(mt) || mo.status !== "agenda" || mo.vote) return;
    if (mt.phase === "sitting1" && !quorum(c.db, mt).ok) {
      hall(c, "no-quorum", id, {}, `nq|${id}|open|${mt.room}`);
      return;
    }
    mo.voteSeq++;
    mo.vote = { seq: mo.voteSeq, ballots: {} };
    c.db.put("motion", id, mo);
  },

  "ballot.cast"(c, p) {
    const id = String(p.motion);
    const mo = c.db.get("motion", id);
    const mt = meetingOf(c.db);
    if (!mo || !mt) return;
    const by = String(p.by);
    const forId = String(p.for ?? p.by);
    const choice = p.choice;
    const same = (b) => !!b && b.by === by && b.choice === choice;
    const refuse = () => hall(c, "ballot-refused", id, { by, for: forId }, `br|${id}|${mo.voteSeq}|${by}|${forId}|${choice}`);
    const cur = mo.vote?.ballots[forId];
    if (cur) {
      if (!same(cur)) refuse();
      return;
    }
    if (same(mo.prev?.[forId])) return; // a kept ballot reported again
    const ok =
      !!mo.vote &&
      isOpen(mt) &&
      roomOf(c.db, by) &&
      isMember(c.db, by) &&
      hasVote(c.db, forId) &&
      mo.about !== forId &&
      ["yes", "no", "abstain"].includes(choice) &&
      (by === forId || proxyHeldBy(c.db, forId, by, mt));
    if (!ok) return refuse();
    mo.vote.ballots[forId] = { by, choice };
    c.db.put("motion", id, mo);
  },

  "vote.closed"(c, p) {
    const id = String(p.motion);
    const mo = c.db.get("motion", id);
    const mt = meetingOf(c.db);
    if (!mo || !mt || !mo.vote || !isOpen(mt)) return;
    if (mt.phase === "sitting1" && !quorum(c.db, mt).ok) {
      hall(c, "no-quorum", id, {}, `nq|${id}|close|${mt.room}|${mo.voteSeq}`);
      mo.vote = null; // the ballots are void; the motion is not decided
      c.db.put("motion", id, mo);
      return;
    }
    const tally = { yes: 0, no: 0, abstain: 0 };
    for (const [f, b] of Object.entries(mo.vote.ballots)) if (hasVote(c.db, f)) tally[b.choice]++;
    const { yes, no, abstain } = tally;
    const passed = mo.changesArticles ? yes >= 1 && 4 * yes >= 3 * (yes + no) : yes > no;
    const data = { yes, no, abstain, passed };
    mo.status = passed ? "passed" : "lost";
    mo.decidedIn = mt.openings;
    mo.prev = mo.vote.ballots;
    mo.vote = null;
    c.db.put("motion", id, mo);
    doc(c, "result", id, data, `result|${id}|${mo.voteSeq}`);
    hall(c, "result", id, data, `result|${id}|${mo.voteSeq}`);
    if (passed) {
      const done = !!c.db.get("taskDone", id);
      c.db.delete("taskDone", id);
      const orphaned = !done && !isMember(c.db, mo.responsible);
      c.db.put("task", id, { id, responsible: mo.responsible, done, orphaned, sentAt: null, overdueSent: false });
      if (orphaned) office(c, { kind: "find-responsible", member: null, about: id, data: {} }, `find|${id}`);
    }
  },

  "minutes.corrected"(c, p) {
    const mi = c.db.get("minutes", MEETING);
    if (!mi || mi.signed || mi.text === p.text) return;
    const next = { id: MEETING, version: mi.version + 1, results: mi.results, text: p.text, signed: false };
    c.db.put("minutes", MEETING, next);
    doc(c, "minutes", null, { results: next.results, text: next.text }, `minutes|${next.version}`);
    emit(c, "minutes.due", { version: next.version }, `minutes.due|${next.version}`);
  },

  "minutes.signed"(c) {
    const mi = c.db.get("minutes", MEETING);
    if (!mi || mi.signed) return;
    c.db.put("minutes", MEETING, { ...mi, signed: true });
    everyone(c, "minutes", null, {}, `minutes|${mi.version}`);
    for (const r of mi.results.filter((r) => r.passed)) {
      const t = c.db.get("task", r.motion);
      if (!t || t.done || t.orphaned || t.sentAt != null || !isMember(c.db, t.responsible)) continue;
      c.db.put("task", r.motion, { ...t, sentAt: c.now });
      tell(c, t.responsible, "your-task", r.motion, {}, r.motion);
      emit(c, "task.started", { motion: r.motion, at: c.now }, `task.started|${r.motion}`);
    }
  },

  "task.done"(c, p) {
    const id = String(p.motion);
    const t = c.db.get("task", id);
    if (!t) {
      c.db.put("taskDone", id, { id });
      return;
    }
    if (!t.done) c.db.put("task", id, { ...t, done: true });
  },
};

function dispatch(c, type, p) {
  H[type]?.(c, p ?? {});
}

// The one step of an event: its tables change here, and what it sends is returned.
function mutateFor(env, event) {
  const c = ctx(env);
  dispatch(c, event.type, event.payload);
  return c.fx;
}

// The chair's record: asked for its signature now, and every 14 days after the last ask.
// Returns the next time it must be looked at (undefined when nothing more is to be done).
function minutesTick(env, v) {
  const mi = env.db.get("minutes", MEETING);
  if (!mi || mi.version !== v || mi.signed) return { fx: [], next: undefined };
  if (mi.askNo !== undefined && env.now() < mi.lastAsk + 14 * DAY) return { fx: [], next: mi.lastAsk + 14 * DAY };
  const n = mi.askNo === undefined ? 0 : mi.askNo + 1;
  return once(env.db, `ask|${v}|${n}`, () => {
    const now = env.now();
    env.db.put("minutes", MEETING, { ...mi, askNo: n, lastAsk: now });
    const c = ctx(env);
    office(c, { kind: "sign-minutes", member: null, about: null, data: {} }, `sign|${v}|${n}`);
    return { fx: c.fx, next: now + 14 * DAY };
  });
}

// The meeting: the invitation at 21 days before, the reminder at 7 days before.
// The timers are runs that sleep; what they do is kept in the outbox, so a repeat changes nothing.
export const scripts = {
  async apply(event, step, env) {
    const fx = await step.do("mutate", () => once(env.db, `event|${event.id}`, () => mutateFor(env, event)));
    await send(step, env, fx);
  },

  async meeting(event, step, env) {
    const plan = await step.do("plan", () => {
      const mt = env.db.get("meeting", MEETING);
      return { invite: mt.date - 21 * DAY, reminder: mt.date - 7 * DAY };
    });
    await step.sleepUntil("invite-time", plan.invite);
    const invited = await step.do("invite", () =>
      once(env.db, "invite", () => {
        const c = ctx(env);
        invite(c);
        return c.fx;
      }),
    );
    await send(step, env, invited);
    await step.sleepUntil("reminder-time", plan.reminder);
    const reminded = await step.do("reminder", () =>
      once(env.db, "reminder", () => {
        const c = ctx(env);
        reminder(c);
        return c.fx;
      }),
    );
    await send(step, env, reminded);
  },

  // One run per minutes record: asks the chair, asks again every 14 days, ends when the record is replaced or signed.
  async minutes(event, step, env) {
    const v = event.payload.version;
    for (;;) {
      const t = await step.do("tick", () => minutesTick(env, v));
      await send(step, env, t.fx);
      if (t.next === undefined) return;
      await step.waitForEvent("wait", { type: ["minutes.corrected", "minutes.signed", "meeting.closed"], until: t.next });
    }
  },

  // Sixty days after your-task: the responsible person is reminded once, if the task is still not done.
  async overdue(event, step, env) {
    const { motion, at } = event.payload;
    await step.sleepUntil("due", at + 60 * DAY);
    const fx = await step.do("check", () =>
      once(env.db, `overdue|${motion}`, () => {
        const t = env.db.get("task", motion);
        if (!t || t.done || t.orphaned || t.overdueSent || !isMember(env.db, t.responsible)) return [];
        env.db.put("task", motion, { ...t, overdueSent: true });
        const c = ctx(env);
        tell(c, t.responsible, "task-overdue", motion, {}, motion);
        return c.fx;
      }),
    );
    await send(step, env, fx);
  },
};

// Which runs hear an event. The report's own change is made by its "apply" run;
// the timers start from the events the change emits.
export function route(event, { db }) {
  if (event.type === "meeting.set") return [{ script: "meeting", id: MEETING, start: true }];
  if (event.type === "minutes.due") return [{ script: "minutes", id: String(event.payload.version), start: true }];
  if (event.type === "task.started") return [{ script: "overdue", id: String(event.payload.motion), start: true }];
  const out = [{ script: "apply", id: event.id, start: true }];
  if (["minutes.corrected", "minutes.signed", "meeting.closed"].includes(event.type)) {
    const mi = db.get("minutes", MEETING);
    if (mi) out.push({ script: "minutes", id: String(mi.version) });
  }
  return out;
}
