// scripts.mjs — the general assembly of Tarn Hollow Community Energy.
//
// Shape: every event is one run ("on"). Every act outside is one run ("act"),
// named by its key, so it is started and done once. Every deadline is one run
// ("timer") that sleeps until its time and then emits a "clock" event.
// All state lives in env.db. Each handler is a pure function of that state and
// the event, and it does its writes and emits inside one step, so a repeat or a
// replay after a stop changes nothing.

const DAY = 864e5;
const ONE = "general";

// ---- helpers --------------------------------------------------------------

const mem = (db, id) =>
  db.get("member", String(id)) ?? { id: String(id), joined: false, left: false, fee: false, listed: false, email: null };
const active = (m) => m.joined && !m.left;
const isActive = (db, id) => id != null && active(mem(db, id));
const voter = (m) => m.listed && m.fee && !m.left;

const meet = (db) =>
  db.get("meet", ONE) ?? {
    id: ONE, date: null, invited: false,
    firstOpened: false, firstClosed: false,
    secondInvited: false, secondMotions: [], secondOpened: false, secondClosed: false,
    over: false, open: null, vote: null, lastVote: null, voteSeq: 0, noq: {},
    agendaVer: 0, seq: 0, sittingResults: [], lastClosed: null,
  };
const putMeet = (db, m) => db.put("meet", ONE, m);
const mayFollow = (m) => !m.over && !m.secondOpened;
const agendaList = (db) => db.find("motion", (x) => x.state === "agenda").map((x) => x.id).sort();
const everyone = (db) => db.find("member", (x) => active(x));
const inRoom = (db, m, id) => {
  const p = db.get("presence", String(id));
  return !!p && p.sitting === m.open && !!p.inRoom;
};
const arrivedToday = (db, m, id) => {
  const p = db.get("presence", String(id));
  return !!p && p.sitting === m.open;
};
const holds = (db, id) => db.get("proxy", String(id))?.state === "held";

// The one way to act outside. The key names the act; a repeat is the same act.
// `guard` is a member: if they have left by the time the act runs, it is not sent.
async function out(c, op, input, key, guard = null) {
  await c.emit("act", { op, input, key, guard }, `act:${key}`);
}

// One member's copy of a message: a mail, or the office's letter to a member without mail.
async function copy(c, id, kind, about, data, tag) {
  const m = mem(c.db, id);
  if (!active(m)) return;
  const key = `copy:${tag}|${id}`;
  if (m.email)
    return out(c, "mail.send", { to: m.id, kind, about: about ?? null, data: data ?? {} }, key, m.id);
  return out(c, "office.task", { kind: "letter", member: m.id, about: about ?? null, data: { ...(data ?? {}), kind } }, key, m.id);
}

// A copy to every member who has left nothing behind.
async function toAll(c, kind, about, data, tag) {
  for (const m of everyone(c.db)) await copy(c, m.id, kind, about, data, tag);
}

// A deadline: the timer run sleeps until `at`, then emits a clock event.
async function timer(c, key, at, clock) {
  await c.emit("timer", { key, at, clock }, `timer:${key}`);
}

// ---- members ----------------------------------------------------------------

async function joined(c, p) {
  const db = c.db;
  const id = String(p.member);
  const m = mem(db, id);
  if (m.left || m.joined) return;
  db.put("member", id, { ...m, joined: true, name: p.name ?? null, email: p.email || null });
  const mt = meet(db);
  if (mt.over) return;
  if (mt.invited) await copy(c, id, "invitation", null, {}, "invitation");
  if (mt.secondInvited) await copy(c, id, "second-invitation", null, { motions: mt.secondMotions }, "second-invitation");
}

function fee(c, p) {
  const id = String(p.member);
  const m = mem(c.db, id);
  if (m.left || m.fee) return;
  c.db.put("member", id, { ...m, fee: true });
}

async function left(c, p) {
  const db = c.db;
  const id = String(p.member);
  const m = mem(db, id);
  if (m.left) return;
  db.put("member", id, { ...m, left: true });
  const mt = meet(db);

  // their motions: drafts are dropped silently; motions on the agenda are withdrawn
  for (const mo of db.find("motion", (x) => x.maker === id)) {
    if (mo.state === "draft") db.put("motion", mo.id, { ...mo, state: "dropped" });
    else if (mo.state === "agenda") await withdrawnNow(c, mo);
  }
  // proxies they held are void; a proxy they gave ends silently
  for (const pr of db.find("proxy", (x) => x.holder === id && x.state === "held")) {
    db.put("proxy", pr.id, { ...pr, state: "void" });
    if (mayFollow(mt)) await copy(c, pr.id, "proxy-void", null, {}, `proxy-void:${pr.seq}`);
  }
  const own = db.get("proxy", id);
  if (own?.state === "held") db.put("proxy", id, { ...own, state: "ended" });
  // out of the room
  const pres = db.get("presence", id);
  if (pres?.inRoom) db.put("presence", id, { ...pres, inRoom: false });
  // passed motions they were to carry out go to the office
  for (const t of db.find("task", (x) => x.responsible === id && x.passed && !x.done && !x.findSent)) {
    db.put("task", t.id, { ...t, findSent: true });
    await findResp(c, t.id);
  }
}

async function returned(c, p) {
  const db = c.db;
  const id = String(p.member);
  const m = mem(db, id);
  if (!active(m) || !m.email || db.get("phone", id)) return;
  db.put("phone", id, { done: true });
  await out(c, "office.task", { kind: "telephone", member: id, about: null, data: {} }, `telephone:${id}`, id);
}

// ---- answers, proxies, presence -------------------------------------------

function said(c, p) {
  const id = String(p.member);
  if (!isActive(c.db, id)) return;
  c.db.put("answer", id, { coming: !!p.coming });
}

// A proxy may be given until 48 hours before the sitting it is for.
function proxyWindow(mt, now) {
  if (mt.date == null) return true;
  if (!mt.firstClosed) return now <= mt.date - 2 * DAY;
  return mt.secondInvited && !mt.secondOpened && now <= mt.date + 14 * DAY - 2 * DAY;
}

async function given(c, p) {
  const db = c.db;
  const g = String(p.from);
  const h = String(p.to);
  const giver = mem(db, g);
  if (!active(giver)) return;
  const cur = db.get("proxy", g);
  if (cur?.state === "held" && cur.holder === h) return; // the one that stands, reported again
  const mt = meet(db);
  const timeOk = proxyWindow(mt, c.now());
  const giverOk = mt.invited ? giver.listed : true; // joined after the invitation: no proxy
  const holderOk =
    h !== g &&
    isActive(db, h) &&
    db.find("proxy", (x) => x.holder === h && x.state === "held" && x.id !== g).length < 2;
  if (timeOk && giverOk && holderOk) {
    mt.seq++;
    putMeet(db, mt);
    db.put("proxy", g, { holder: h, state: "held", seq: mt.seq });
    await copy(c, g, "proxy-accepted", null, {}, `proxy-accepted:${mt.seq}`);
  } else {
    await copy(c, g, "proxy-refused", null, {}, `proxy-refused:${g}:${h}`);
  }
}

function takenBack(c, p) {
  const db = c.db;
  const g = String(p.from);
  const cur = db.get("proxy", g);
  const mt = meet(db);
  if (cur?.state !== "held" || mt.open != null || mt.over) return;
  db.put("proxy", g, { ...cur, state: "taken" });
}

function arrived(c, p) {
  const db = c.db;
  const mt = meet(db);
  const id = String(p.member);
  if (mt.open == null || !isActive(db, id)) return;
  const cur = db.get("presence", id);
  if (cur?.sitting === mt.open && cur.inRoom) return;
  db.put("presence", id, { sitting: mt.open, inRoom: true });
}

function wentHome(c, p) {
  const db = c.db;
  const mt = meet(db);
  const id = String(p.member);
  if (mt.open == null) return;
  const cur = db.get("presence", id);
  if (!cur || cur.sitting !== mt.open || !cur.inRoom) return;
  db.put("presence", id, { ...cur, inRoom: false });
}

// ---- motions ----------------------------------------------------------------

async function sent(c, p) {
  const db = c.db;
  const id = String(p.motion);
  if (db.get("motion", id)) return;
  const mt = meet(db);
  const maker = String(p.by);
  const mo = {
    maker, title: p.title ?? null, text: p.text ?? null, changesArticles: !!p.changesArticles,
    about: p.about ?? null, responsible: p.responsible ?? null,
    state: "draft", receivedAt: c.now(), withdrawals: 0, takeovers: 0,
  };
  if (!isActive(db, maker)) mo.state = "dropped";
  else if (mt.date != null && c.now() > mt.date - 28 * DAY) mo.state = "late";
  db.put("motion", id, mo);
  if (mo.state === "late") await copy(c, maker, "motion-late", id, {}, `motion-late:${id}`);
  // reports about this motion that came before it were kept; replay them now
  const early = db.get("early", id);
  db.delete("early", id);
  for (const r of early?.list ?? []) await motionReport(c, r.type, r.payload);
}

async function motionReport(c, type, p) {
  const db = c.db;
  const id = String(p.motion);
  const mo = db.get("motion", id);
  if (!mo) {
    const e = db.get("early", id) ?? { list: [] };
    e.list.push({ type, payload: p });
    db.put("early", id, e);
    return;
  }
  if (type === "motion.supported") return supported(c, mo, p);
  if (type === "motion.changed") return changed(c, mo, p);
  if (type === "motion.withdrawn") return withdrawn(c, mo, p);
  if (type === "motion.takenOver") return takenOver(c, mo, p);
}

function supported(c, mo, p) {
  const by = String(p.by);
  if (!isActive(c.db, by) || !["draft", "agenda", "withdrawn"].includes(mo.state)) return;
  c.db.put("supports", `${mo.id}|${by}`, { motion: mo.id, member: by });
}

async function tooLate(c, mo, text) {
  await copy(c, mo.maker, "change-too-late", mo.id, {}, `change-too-late:${mo.id}:${JSON.stringify(text)}`);
}

async function changed(c, mo, p) {
  const db = c.db;
  if (String(p.by) !== mo.maker || p.text == null || p.text === mo.text) return;
  if (mo.state === "draft") {
    db.put("motion", mo.id, { ...mo, text: p.text });
    return;
  }
  if (mo.state === "agenda") {
    const mt = meet(db);
    if (mt.date != null && c.now() > mt.date - 15 * DAY) return tooLate(c, mo, p.text);
    db.put("motion", mo.id, { ...mo, text: p.text });
    await agendaNew(c, mo.id);
    return;
  }
  if (["passed", "defeated", "dead"].includes(mo.state)) return tooLate(c, mo, p.text);
}

// The agenda is made anew, and the members told, when a text on it changes.
async function agendaNew(c, id) {
  const mt = meet(c.db);
  mt.agendaVer++;
  putMeet(c.db, mt);
  await out(c, "documents.make", { kind: "agenda", about: null, data: { motions: agendaList(c.db) } }, `agenda:${mt.agendaVer}`);
  await toAll(c, "agenda-changed", id, {}, `agenda-changed:${id}:${mt.agendaVer}`);
}

async function withdrawn(c, mo, p) {
  if (String(p.by) !== mo.maker) return;
  if (mo.state === "draft") {
    c.db.put("motion", mo.id, { ...mo, state: "dropped" });
    return;
  }
  if (mo.state !== "agenda" || meet(c.db).open != null) return;
  await withdrawnNow(c, mo);
}

// Withdrawn by the maker (or the maker left) after the invitation: everybody is told,
// unless a sitting is open, when it is dead at once.
async function withdrawnNow(c, mo) {
  const db = c.db;
  const mt = meet(db);
  const withdrawals = (mo.withdrawals ?? 0) + 1;
  if (mt.open != null) {
    db.put("motion", mo.id, { ...mo, state: "dead", withdrawals });
    if (mt.vote?.motion === mo.id) {
      mt.vote = null;
      putMeet(db, mt);
    }
  } else {
    db.put("motion", mo.id, { ...mo, state: "withdrawn", withdrawals });
  }
  await toAll(c, "motion-withdrawn", mo.id, {}, `motion-withdrawn:${mo.id}:${withdrawals}`);
}

async function takenOver(c, mo, p) {
  const db = c.db;
  const by = String(p.by);
  if (mo.state !== "withdrawn" || meet(db).open != null || by === mo.maker) return;
  if (!db.get("supports", `${mo.id}|${by}`) || !isActive(db, by)) return;
  mo.takeovers = (mo.takeovers ?? 0) + 1;
  db.put("motion", mo.id, { ...mo, maker: by, state: "agenda", takeovers: mo.takeovers });
  await toAll(c, "motion-stands", mo.id, {}, `motion-stands:${mo.id}:${mo.takeovers}`);
}

async function sentCall(c, p) {
  const db = c.db;
  const mt = meet(db);
  if (mt.date != null) return;
  mt.date = Number(p.date);
  putMeet(db, mt);
  // drafts that came after the limit are late
  for (const mo of db.find("motion", (x) => x.state === "draft" && x.receivedAt > mt.date - 28 * DAY)) {
    db.put("motion", mo.id, { ...mo, state: "late" });
    await copy(c, mo.maker, "motion-late", mo.id, {}, `motion-late:${mo.id}`);
  }
  await timer(c, "invite", mt.date - 21 * DAY, { what: "invite" });
  await timer(c, "reminder", mt.date - 7 * DAY, { what: "reminder" });
}

// The invitation: who is listed, which motions stand, the agenda, the letters.
async function invite(c) {
  const db = c.db;
  const mt = meet(db);
  if (mt.invited || mt.date == null) return;
  const unsupported = [];
  for (const mo of db.find("motion", (x) => x.state === "draft")) {
    const n = db.find("supports", (s) => s.motion === mo.id && s.member !== mo.maker && isActive(db, s.member)).length;
    if (n >= 2) db.put("motion", mo.id, { ...mo, state: "agenda" });
    else {
      db.put("motion", mo.id, { ...mo, state: "out" });
      unsupported.push(mo);
    }
  }
  for (const m of everyone(db)) db.put("member", m.id, { ...m, listed: true });
  mt.invited = true;
  putMeet(db, mt);
  await out(c, "documents.make", { kind: "agenda", about: null, data: { motions: agendaList(db) } }, `agenda:${mt.agendaVer}`);
  await toAll(c, "invitation", null, {}, "invitation");
  for (const mo of unsupported) await copy(c, mo.maker, "motion-unsupported", mo.id, {}, `motion-unsupported:${mo.id}`);
}

async function reminder(c) {
  const db = c.db;
  const mt = meet(db);
  if (mt.date == null || mt.firstOpened) return;
  for (const m of db.find("member", (x) => voter(x))) {
    if (db.get("answer", m.id) || holds(db, m.id)) continue;
    await copy(c, m.id, "reminder", null, {}, "reminder");
  }
}

// ---- sittings ---------------------------------------------------------------

async function opened(c) {
  const db = c.db;
  const mt = meet(db);
  const now = c.now();
  if (mt.open != null || mt.over || mt.date == null) return;
  let n = null;
  if (!mt.firstOpened && !mt.firstClosed && now >= mt.date - DAY) n = 1;
  else if (mt.firstClosed && mt.secondInvited && !mt.secondOpened && now >= mt.date + 13 * DAY) n = 2;
  if (n === null) return;
  if (n === 1) mt.firstOpened = true;
  else mt.secondOpened = true;
  mt.open = n;
  mt.sittingResults = [];
  putMeet(db, mt);
  for (const mo of db.find("motion", (x) => x.state === "withdrawn")) db.put("motion", mo.id, { ...mo, state: "dead" });
}

async function closed(c) {
  const db = c.db;
  const mt = meet(db);
  const now = c.now();
  if (mt.open != null) return closeSitting(c, mt.open);
  if (mt.date == null || mt.over) return;
  if (!mt.firstOpened && !mt.firstClosed && now >= mt.date) {
    mt.firstOpened = true;
    putMeet(db, mt);
    return closeSitting(c, 1);
  }
  if (mt.firstClosed && mt.secondInvited && !mt.secondOpened && now >= mt.date + 14 * DAY) {
    mt.secondOpened = true;
    putMeet(db, mt);
    return closeSitting(c, 2);
  }
}

async function closeSitting(c, n) {
  const db = c.db;
  const mt = meet(db);
  mt.open = null;
  mt.vote = null; // a vote still open is void
  for (const mo of db.find("motion", (x) => x.state === "withdrawn")) db.put("motion", mo.id, { ...mo, state: "dead" });
  let second = [];
  if (n === 1) {
    mt.firstClosed = true;
    second = agendaList(db);
    if (second.length) {
      mt.secondInvited = true;
      mt.secondMotions = second;
    } else mt.over = true;
  } else {
    mt.secondClosed = true;
    mt.over = true;
    for (const mo of db.find("motion", (x) => x.state === "agenda")) db.put("motion", mo.id, { ...mo, state: "dead" });
  }
  const prev = n === 2 ? db.get("minutes", "1") : undefined;
  const carried = prev && !prev.signed ? prev.results : [];
  const results = [...carried, ...mt.sittingResults];
  mt.sittingResults = [];
  mt.lastClosed = n;
  putMeet(db, mt);
  const version = (db.get("minutes", String(n))?.version ?? 0) + 1;
  const rec = { sitting: n, version, results, text: null, signed: false };
  db.put("minutes", String(n), rec);
  await out(c, "documents.make", { kind: "minutes", about: null, data: { results } }, `minutes:${n}:${version}`);
  await askSign(c, rec, 0);
  if (n === 1 && second.length) await toAll(c, "second-invitation", null, { motions: second }, "second-invitation");
}

// ---- votes ------------------------------------------------------------------

function quorum(db, mt) {
  const voters = db.find("member", (x) => voter(x));
  let count = 0;
  for (const v of voters) {
    if (inRoom(db, mt, v.id)) {
      count++;
      continue;
    }
    if (arrivedToday(db, mt, v.id)) continue; // a proxy sleeps for the day its giver arrived
    const pr = db.get("proxy", v.id);
    if (pr?.state === "held" && inRoom(db, mt, pr.holder)) count++;
  }
  return { ok: count * 3 >= voters.length, count, total: voters.length };
}

async function voteOpened(c, p) {
  const db = c.db;
  const mt = meet(db);
  const id = String(p.motion);
  if (mt.open == null || mt.vote) return;
  const mo = db.get("motion", id);
  if (!mo || mo.state !== "agenda") return;
  if (mt.open === 1 && !quorum(db, mt).ok) {
    const n = (mt.noq[id] ?? 0) + 1;
    mt.noq[id] = n;
    putMeet(db, mt);
    await out(c, "hall.tell", { kind: "no-quorum", about: id, data: {} }, `no-quorum:${id}:${n}`);
    return;
  }
  mt.voteSeq++;
  mt.vote = { motion: id, seq: mt.voteSeq, ballots: {} };
  putMeet(db, mt);
}

async function ballot(c, p) {
  const db = c.db;
  const mt = meet(db);
  const id = String(p.motion);
  const by = String(p.by);
  const f = String(p.for ?? p.by);
  const choice = p.choice;
  const same = (b) => !!b && b.by === by && b.choice === choice;
  // a ballot kept in this vote or the last one, reported again: nothing
  if ((mt.vote?.motion === id && same(mt.vote.ballots[f])) || (mt.lastVote?.motion === id && same(mt.lastVote.ballots[f]))) return;
  const seq = mt.vote?.seq ?? 0;
  const refuse = () =>
    out(c, "hall.tell", { kind: "ballot-refused", about: id, data: { by, for: f } }, `ballot-refused:${id}:${by}:${f}:${choice}:${seq}`);
  const v = mt.vote;
  const mo = db.get("motion", id);
  if (!v || v.motion !== id || v.ballots[f] || !mo) return refuse();
  const proxyOk = by === f || (() => {
    const pr = db.get("proxy", f);
    return pr?.state === "held" && pr.holder === by && !arrivedToday(db, mt, f);
  })();
  const ok =
    ["yes", "no", "abstain"].includes(choice) &&
    inRoom(db, mt, by) &&
    voter(mem(db, f)) &&
    mo.about !== f &&
    proxyOk;
  if (!ok) return refuse();
  v.ballots[f] = { by, choice };
  putMeet(db, mt);
}

async function voteClosed(c, p) {
  const db = c.db;
  const mt = meet(db);
  const id = String(p.motion);
  const v = mt.vote;
  if (mt.open == null || !v || v.motion !== id) return;
  mt.vote = null;
  mt.lastVote = { motion: id, ballots: v.ballots };
  if (mt.open === 1 && !quorum(db, mt).ok) {
    putMeet(db, mt);
    await out(c, "hall.tell", { kind: "no-quorum", about: id, data: {} }, `no-quorum-close:${id}:${v.seq}`);
    return;
  }
  let yes = 0, no = 0, abstain = 0;
  for (const [f, b] of Object.entries(v.ballots)) {
    if (!voter(mem(db, f))) continue; // who has left has no vote
    if (b.choice === "yes") yes++;
    else if (b.choice === "no") no++;
    else abstain++;
  }
  const mo = db.get("motion", id);
  if (!mo) return;
  const passed = mo.changesArticles ? yes >= 1 && 4 * yes >= 3 * (yes + no) : yes > no;
  mo.state = passed ? "passed" : "defeated";
  db.put("motion", id, mo);
  mt.sittingResults.push({ motion: id, passed });
  putMeet(db, mt);
  const data = { yes, no, abstain, passed };
  await out(c, "documents.make", { kind: "result", about: id, data }, `result:${id}`);
  await out(c, "hall.tell", { kind: "result", about: id, data }, `hall-result:${id}`);
  if (passed) await pass(c, mo);
}

// ---- minutes and tasks ------------------------------------------------------

async function askSign(c, rec, k) {
  await out(c, "office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign:${rec.sitting}:${rec.version}:${k}`);
  await timer(c, `ask:${rec.sitting}:${rec.version}:${k + 1}`, c.now() + 14 * DAY, {
    what: "ask", sitting: rec.sitting, version: rec.version, k: k + 1,
  });
}

async function corrected(c, p) {
  const db = c.db;
  const mt = meet(db);
  if (mt.lastClosed == null || p.text == null) return;
  const rec = db.get("minutes", String(mt.lastClosed));
  if (!rec || rec.signed || rec.text === p.text) return;
  rec.text = p.text;
  rec.version += 1;
  db.put("minutes", String(rec.sitting), rec);
  await out(c, "documents.make", { kind: "minutes", about: null, data: { results: rec.results, text: rec.text } }, `minutes:${rec.sitting}:${rec.version}`);
  await askSign(c, rec, 0);
}

async function signed(c) {
  const db = c.db;
  const mt = meet(db);
  if (mt.lastClosed == null) return;
  const rec = db.get("minutes", String(mt.lastClosed));
  if (!rec || rec.signed) return;
  rec.signed = true;
  db.put("minutes", String(rec.sitting), rec);
  await toAll(c, "minutes", null, {}, `minutes:${rec.sitting}:${rec.version}`);
  for (const r of rec.results) if (r.passed) await tell(c, r.motion);
}

async function pass(c, mo) {
  const id = mo.id;
  const t = c.db.get("task", id) ?? { done: false, told: false, findSent: false, overdueSent: false };
  t.passed = true;
  t.responsible = mo.responsible ?? null;
  if (!t.done && t.responsible && !isActive(c.db, t.responsible)) t.findSent = true;
  c.db.put("task", id, t);
  if (t.findSent && !t.done) await findResp(c, id);
}

// The responsible person hears of their task once the minutes are signed.
async function tell(c, motion) {
  const id = String(motion);
  const t = c.db.get("task", id);
  if (!t || !t.passed || t.done || t.told || t.findSent) return;
  const r = t.responsible;
  if (r && isActive(c.db, r)) {
    c.db.put("task", id, { ...t, told: true });
    await copy(c, r, "your-task", id, {}, `your-task:${id}`);
    await timer(c, `overdue:${id}`, c.now() + 60 * DAY, { what: "overdue", motion: id });
  } else {
    c.db.put("task", id, { ...t, findSent: true });
    await findResp(c, id);
  }
}

async function findResp(c, id) {
  await out(c, "office.task", { kind: "find-responsible", member: null, about: id, data: {} }, `find:${id}`);
}

async function overdue(c, id) {
  const db = c.db;
  const t = db.get("task", String(id));
  if (!t || !t.told || t.done || t.overdueSent || !isActive(db, t.responsible)) return;
  db.put("task", t.id, { ...t, overdueSent: true });
  await copy(c, t.responsible, "task-overdue", t.id, {}, `task-overdue:${t.id}`);
}

function taskDone(c, p) {
  const id = String(p.motion);
  const t = c.db.get("task", id) ?? { passed: false, told: false, findSent: false, overdueSent: false, responsible: null };
  if (t.done) return;
  c.db.put("task", id, { ...t, done: true });
}

// ---- the clock ----------------------------------------------------------------

async function clock(c, p) {
  if (p.what === "invite") return invite(c);
  if (p.what === "reminder") return reminder(c);
  if (p.what === "overdue") return overdue(c, p.motion);
  if (p.what === "ask") {
    const rec = c.db.get("minutes", String(p.sitting));
    if (rec && !rec.signed && rec.version === p.version) return askSign(c, rec, p.k);
  }
}

// ---- dispatch -----------------------------------------------------------------

async function apply(c, e) {
  const p = e.payload ?? {};
  switch (e.type) {
    case "member.joined": return joined(c, p);
    case "member.left": return left(c, p);
    case "fee.paid": return fee(c, p);
    case "meeting.called": return sentCall(c, p);
    case "motion.sent": return sent(c, p);
    case "motion.supported":
    case "motion.changed":
    case "motion.withdrawn":
    case "motion.takenOver": return motionReport(c, e.type, p);
    case "mail.returned": return returned(c, p);
    case "attendance.said": return said(c, p);
    case "proxy.given": return given(c, p);
    case "proxy.takenBack": return takenBack(c, p);
    case "meeting.opened": return opened(c);
    case "member.arrived": return arrived(c, p);
    case "member.wentHome": return wentHome(c, p);
    case "vote.opened": return voteOpened(c, p);
    case "ballot.cast": return ballot(c, p);
    case "vote.closed": return voteClosed(c, p);
    case "meeting.closed": return closed(c);
    case "minutes.corrected": return corrected(c, p);
    case "minutes.signed": return signed(c);
    case "task.done": return taskDone(c, p);
    case "clock": return clock(c, p);
    default: return;
  }
}

export const scripts = {
  // every event, once
  async on(event, step, env) {
    const c = { db: env.db, now: env.now, emit: env.emit };
    await step.do("apply", () => apply(c, event));
  },
  // one act outside, once; a member's copy is not sent once that member has left
  async act(event, step, env) {
    const { op, input, key, guard } = event.payload;
    await step.do("call", () => (guard && !isActive(env.db, guard) ? null : env.call(op, input, key)));
  },
  // a deadline
  async timer(event, step, env) {
    const { at, key, clock } = event.payload;
    await step.sleepUntil("wait", at);
    await step.do("fire", () => env.emit("clock", clock, `clock:${key}`));
  },
};

/** Which runs hear an event. */
export function route(event) {
  if (event.type === "timer") return [{ script: "timer", id: event.payload.key, start: true }];
  if (event.type === "act") return [{ script: "act", id: event.payload.key, start: true }];
  return [{ script: "on", id: event.id, start: true }];
}
