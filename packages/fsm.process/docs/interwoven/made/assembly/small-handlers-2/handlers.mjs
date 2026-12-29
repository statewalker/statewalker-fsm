// The general assembly of Tarn Hollow Community Energy, as event handlers.
//
// Rules this program lives by:
// - Every external act carries a key that names the reason for it, so a repeated
//   handler run (after a failure, a stop, or a duplicate report) never repeats the act.
// - Handlers read and write through a buffer (`book`). All external calls happen first;
//   the buffered writes are flushed last. A handler that fails or is stopped leaves
//   the database as it was, so it can simply run again from the top.
// - Duplicate reports are detected by the state they would change, not by event id.

const DAY = 864e5;
const TWO_DAYS = 2 * DAY;
const CHOICES = ["yes", "no", "abstain"];

// ---------- buffered database view ----------

function book(db) {
  const seen = new Map(); // "table\0id" -> { table, id, row }
  const k = (t, id) => `${t}\u0000${id}`;
  return {
    get(table, id) {
      if (id === undefined || id === null) return undefined;
      const key = k(table, String(id));
      if (!seen.has(key)) seen.set(key, { table, id: String(id), row: db.get(table, String(id)) });
      return seen.get(key).row;
    },
    put(table, id, row) {
      seen.set(k(table, String(id)), { table, id: String(id), row: { ...row, id: String(id) } });
    },
    find(table, test = () => true) {
      const map = new Map(db.find(table, () => true).map((r) => [String(r.id), r]));
      for (const e of seen.values()) {
        if (e.table !== table) continue;
        if (e.row) map.set(e.id, e.row);
        else map.delete(e.id);
      }
      return [...map.values()].filter(test);
    },
    // The assembly row holds the markers that other steps depend on (invitation sent,
    // meeting closed), so it is written last: a stop part-way leaves no marker ahead of its rows.
    flush() {
      const entries = [...seen.values()];
      for (const e of entries) if (e.row && e.table !== "assembly") db.put(e.table, e.id, e.row);
      for (const e of entries) if (e.row && e.table === "assembly") db.put(e.table, e.id, e.row);
      seen.clear();
    },
  };
}

// ---------- rules on rows ----------

const isMember = (r) => !!r && r.joined === true && r.left !== true;
const voter = (r) => isMember(r) && r.invited === true && r.paid === true;
const arrivedIn = (r, n) => !!r && (r.arrived ?? []).includes(n);
const asmOf = (B) =>
  B.get("assembly", "main") ?? { id: "main", called: false, date: null, invitedAt: null, open: 0, closed: 0, second: false };
// The meeting that is open, or else the one that will open next (0 if none).
const cur = (a) => a.open || (a.closed === 0 ? 1 : a.closed === 1 && a.second ? 2 : 0);
const dateOf = (a, n) => (n === 2 ? a.date + 14 * DAY : a.date);
const voteId = (n, mid) => `${n}|${mid}`;
const ballotId = (n, mid, att, who) => `${n}|${mid}|${att}|${who}`;

function presence(B, n) {
  const all = B.find("member", () => true);
  const byId = new Map(all.map((r) => [String(r.id), r]));
  const voters = all.filter(voter);
  let present = 0;
  for (const g of voters) {
    if (g.inRoom) {
      present++;
      continue;
    }
    if (g.proxy && !arrivedIn(g, n)) {
      const h = byId.get(String(g.proxy.to));
      if (isMember(h) && h.inRoom) present++;
    }
  }
  return { total: voters.length, present };
}
const quorate = (B, n) => {
  const { total, present } = presence(B, n);
  return 3 * present >= total;
};

function resultsOf(B, n) {
  return B.find("motion", (m) => m.result?.meeting === n)
    .sort((x, y) => x.result.seq - y.result.seq || (x.id < y.id ? -1 : 1))
    .map((m) => ({ motion: m.id, passed: m.result.passed }));
}

// ---------- outside acts ----------

// One mail to a member: the mail if we have an address, else a letter task from the office.
async function tell(ctx, rec, kind, opts = {}) {
  if (!isMember(rec)) return;
  const about = opts.about ?? null;
  const key = `${kind}|${opts.key ?? ""}|${rec.id}`;
  if (rec.email) {
    await ctx.call("mail.send", { to: rec.id, kind, about, data: opts.data ?? {} }, key);
  } else {
    await ctx.call("office.task", { kind: "letter", member: rec.id, about, data: { kind } }, key);
  }
}

// The same mail to every member (not `except`).
async function toAll(ctx, B, kind, opts = {}) {
  for (const r of B.find("member", isMember)) {
    if (r.id === opts.except) continue;
    await tell(ctx, r, kind, opts);
  }
}

// Ends a vote: the hall is told no quorum, or the result is made and told.
// Writes go to the buffer; the caller flushes.
async function closeVote(ctx, B, eventId, n, v) {
  if (n === 1 && !quorate(B, 1)) {
    await ctx.call("hall.tell", { kind: "no-quorum", about: v.motion, data: {} }, `no-quorum|${eventId}`);
    B.put("vote", v.id, { ...v, open: false });
    return;
  }
  const ballots = B.find("ballot", (b) => b.meeting === n && b.motion === v.motion && b.attempt === v.attempt);
  const yes = ballots.filter((b) => b.choice === "yes").length;
  const no = ballots.filter((b) => b.choice === "no").length;
  const abstain = ballots.filter((b) => b.choice === "abstain").length;
  const m = B.get("motion", v.motion);
  const passed = m.changesArticles ? yes >= 1 && 4 * yes >= 3 * (yes + no) : yes > no;
  const data = { yes, no, abstain, passed };
  const key = `${n}|${v.motion}|${v.attempt}`;
  await ctx.call("documents.make", { kind: "result", about: v.motion, data }, `result|${key}`);
  await ctx.call("hall.tell", { kind: "result", about: v.motion, data }, `result|${key}`);
  B.put("vote", v.id, { ...v, open: false });
  B.put("motion", v.motion, { ...m, status: "decided", result: { meeting: n, passed, seq: ctx.now() } });
}

// ---------- the handlers ----------

export const on = {
  // ----- members -----

  "member.joined": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.member);
    const r = B.get("member", id) ?? { id };
    if (r.joined || r.left) return; // a repeat, or a member who has left stays gone
    const a = asmOf(B);
    const row = {
      ...r,
      joined: true,
      name: ev.payload.name ?? null,
      email: ev.payload.email ?? null,
      invited: false,
      paid: r.paid ?? false,
      inRoom: r.inRoom ?? false,
      joinedAt: ctx.now(),
    };
    // Joining after the invitation: the invitation at once, but no vote at this meeting.
    if (a.invitedAt != null) await tell(ctx, row, "invitation", { key: "invitation" });
    B.put("member", id, row);
    B.flush();
  },

  "member.left": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.member);
    const r = B.get("member", id) ?? { id };
    if (r.left) return;
    const a = asmOf(B);

    // Motions this member made are treated as withdrawn.
    for (const m of B.find("motion", (x) => x.by === id && (x.status === "open" || x.status === "stands"))) {
      const after = m.status === "stands";
      if (after) await toAll(ctx, B, "motion-withdrawn", { about: m.id, key: `${ev.id}|${m.id}`, except: id });
      B.put("motion", m.id, { ...m, status: "withdrawn", afterInvite: after });
    }

    // A passed motion whose task was assigned to this member must go to someone else.
    for (const m of B.find("motion", (x) => x.responsible === id && x.result?.passed && !x.done && x.task === "assigned")) {
      await ctx.call("office.task", { kind: "find-responsible", member: null, about: m.id, data: {} }, `find-responsible|${m.id}`);
      B.put("motion", m.id, { ...B.get("motion", m.id), task: "reassigned" });
    }

    // Proxies given to this member: the givers learn that they are void, while no meeting is open.
    if (a.open === 0) {
      for (const g of B.find("member", (x) => x.id !== id && isMember(x) && x.proxy?.to === id)) {
        await tell(ctx, g, "proxy-void", { key: id });
        B.put("member", g.id, { ...g, proxy: null });
      }
    }

    B.put("member", id, { ...r, left: true, inRoom: false, proxy: null });
    B.flush();
  },

  "fee.paid": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.member);
    const r = B.get("member", id) ?? { id };
    if (r.paid) return;
    B.put("member", id, { ...r, paid: true });
    B.flush();
  },

  "mail.returned": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.member);
    const r = B.get("member", id);
    if (!isMember(r) || r.telephoned) return;
    await ctx.call("office.task", { kind: "telephone", member: id, about: null, data: {} }, `telephone|${id}`);
    B.put("member", id, { ...r, telephoned: true });
    B.flush();
  },

  "attendance.said": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.member);
    const r = B.get("member", id) ?? { id };
    if (r.left) return;
    B.put("member", id, { ...r, attending: ev.payload.coming === true });
    B.flush();
  },

  "proxy.given": async (ev, ctx) => {
    const B = book(ctx.db);
    const from = String(ev.payload.from);
    const to = String(ev.payload.to);
    const g = B.get("member", from);
    if (!g) throw new Error(`member ${from} is not known yet`);
    if (!isMember(g)) return;
    if (g.proxy?.to === to) return; // the same proxy again
    const a = asmOf(B);
    const tgt = cur(a);
    const h = B.get("member", to);
    const holds = B.find("member", (x) => x.id !== from && x.proxy?.to === to).length;
    const late = tgt !== 0 && a.date != null && ctx.now() > dateOf(a, tgt) - TWO_DAYS;
    const ok = tgt !== 0 && !late && from !== to && isMember(h) && holds < 2;
    if (ok) {
      await tell(ctx, g, "proxy-accepted", { key: ev.id });
      B.put("member", from, { ...g, proxy: { to } });
    } else {
      await tell(ctx, g, "proxy-refused", { key: `${to}@${tgt}` });
    }
    B.flush();
  },

  "proxy.takenBack": async (ev, ctx) => {
    const B = book(ctx.db);
    const from = String(ev.payload.from);
    const g = B.get("member", from);
    if (!isMember(g) || !g.proxy || asmOf(B).open !== 0) return;
    B.put("member", from, { ...g, proxy: null });
    B.flush();
  },

  "member.arrived": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.member);
    const r = B.get("member", id) ?? { id };
    if (r.left) return;
    const n = cur(asmOf(B));
    const arrived = r.arrived ?? [];
    B.put("member", id, {
      ...r,
      inRoom: true,
      arrived: n && !arrived.includes(n) ? [...arrived, n] : arrived,
    });
    B.flush();
  },

  "member.wentHome": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.member);
    const r = B.get("member", id);
    if (!r || !r.inRoom) return;
    B.put("member", id, { ...r, inRoom: false });
    B.flush();
  },

  // ----- the meeting -----

  "meeting.called": async (ev, ctx) => {
    const B = book(ctx.db);
    const a = asmOf(B);
    if (a.called) return;
    const date = Number(ev.payload.date);
    ctx.later("invite", date - 21 * DAY, "assembly.invite", {});
    ctx.later("remind", date - 7 * DAY, "assembly.remind", {});
    B.put("assembly", "main", { ...a, called: true, date });
    B.flush();
  },

  "meeting.opened": async (ev, ctx) => {
    const B = book(ctx.db);
    const a = asmOf(B);
    if (a.open) return;
    let n;
    if (a.closed === 0) {
      if (!a.called) throw new Error("the meeting is not called yet");
      n = 1;
    } else if (a.closed === 1 && a.second) n = 2;
    else return;
    B.put("assembly", "main", { ...a, open: n });
    B.flush();
  },

  "meeting.closed": async (ev, ctx) => {
    const B = book(ctx.db);
    const a = asmOf(B);
    const n = a.open;
    if (!n) return;

    // A vote still open ends with the meeting.
    for (const v of B.find("vote", (x) => x.meeting === n && x.open)) await closeVote(ctx, B, ev.id, n, v);

    // The minutes, and the task to sign them.
    await ctx.call("documents.make", { kind: "minutes", about: null, data: { results: resultsOf(B, n) } }, `minutes|${n}|0`);
    await ctx.call("office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign-minutes|${n}|0|1`);
    ctx.later(`sign-again|${n}`, ctx.now() + 14 * DAY, "assembly.sign-again", { meeting: n });
    B.put("minutes", String(n), { id: String(n), version: 0, asks: 1, signed: false });

    // Motions left undecided go to the second meeting. The list is kept on the assembly row.
    let second = a.second;
    let secondMotions = a.secondMotions ?? [];
    if (n === 1) {
      const left = B.find("motion", (x) => x.agenda === 1 && x.status === "stands" && !x.result)
        .map((x) => x.id)
        .sort();
      second = left.length > 0;
      secondMotions = left;
      if (second) {
        for (const r of B.find("member", isMember)) {
          await tell(ctx, r, "second-invitation", { key: "second", data: { motions: left } });
        }
      }
    }

    // Proxies to members who have left are void before the next meeting.
    for (const g of B.find("member", (x) => isMember(x) && x.proxy && !isMember(B.get("member", x.proxy.to)))) {
      await tell(ctx, g, "proxy-void", { key: g.proxy.to });
      B.put("member", g.id, { ...g, proxy: null });
    }

    // Everybody leaves the room.
    for (const r of B.find("member", (x) => x.inRoom)) B.put("member", r.id, { ...r, inRoom: false });

    B.put("assembly", "main", { ...a, open: 0, closed: n, second, secondMotions });
    B.flush();
  },

  // ----- motions -----

  "motion.sent": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.motion);
    if (B.get("motion", id)) return;
    const by = String(ev.payload.by);
    const maker = B.get("member", by);
    if (!maker) throw new Error(`member ${by} is not known yet`);
    if (!isMember(maker)) return;
    const a = asmOf(B);
    const late = a.date != null && ctx.now() > a.date - 28 * DAY;
    if (late) await tell(ctx, maker, "motion-late", { about: id, key: id });
    B.put("motion", id, {
      id,
      by,
      title: ev.payload.title ?? null,
      text: ev.payload.text ?? null,
      changesArticles: ev.payload.changesArticles === true,
      about: ev.payload.about ?? null,
      responsible: ev.payload.responsible ?? null,
      status: late ? "late" : "open",
      sentAt: ctx.now(),
    });
    B.flush();
  },

  "motion.supported": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.motion);
    const by = String(ev.payload.by);
    const sid = `${id}|${by}`;
    if (B.get("support", sid)) return;
    B.put("support", sid, { motion: id, by });
    B.flush();
  },

  "motion.changed": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.motion);
    const m = B.get("motion", id);
    if (!m) throw new Error(`motion ${id} is not known yet`);
    if (String(ev.payload.by) !== m.by || ev.payload.text === m.text) return;
    if (m.status === "open") {
      // Before the invitation: no word is said about it.
      B.put("motion", id, { ...m, text: ev.payload.text });
    } else if (m.status === "stands") {
      const a = asmOf(B);
      if (ctx.now() > a.date - 15 * DAY) {
        await tell(ctx, B.get("member", m.by), "change-too-late", { about: id, key: id });
      } else {
        const standing = B.find("motion", (x) => x.status === "stands" && x.agenda === 1)
          .map((x) => x.id)
          .sort();
        await ctx.call("documents.make", { kind: "agenda", about: null, data: { motions: standing } }, `agenda|${ev.id}`);
        await toAll(ctx, B, "agenda-changed", { about: id, key: ev.id });
        B.put("motion", id, { ...m, text: ev.payload.text });
      }
    }
    B.flush();
  },

  "motion.withdrawn": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.motion);
    const m = B.get("motion", id);
    if (!m) throw new Error(`motion ${id} is not known yet`);
    if (String(ev.payload.by) !== m.by) return;
    if (m.status !== "open" && m.status !== "stands") return;
    if (asmOf(B).open) return; // too late: the meeting has opened
    const after = m.status === "stands";
    if (after) await toAll(ctx, B, "motion-withdrawn", { about: id, key: ev.id });
    B.put("motion", id, { ...m, status: "withdrawn", afterInvite: after });
    B.flush();
  },

  "motion.takenOver": async (ev, ctx) => {
    const B = book(ctx.db);
    const id = String(ev.payload.motion);
    const m = B.get("motion", id);
    if (!m) throw new Error(`motion ${id} is not known yet`);
    const by = String(ev.payload.by);
    if (m.status !== "withdrawn" || !m.afterInvite || asmOf(B).open) return;
    if (by === m.by || !isMember(B.get("member", by)) || !B.get("support", `${id}|${by}`)) return;
    await toAll(ctx, B, "motion-stands", { about: id, key: ev.id });
    B.put("motion", id, { ...m, by, status: "stands" });
    B.flush();
  },

  // ----- the invitation -----

  "assembly.invite": async (ev, ctx) => {
    const B = book(ctx.db);
    const a = asmOf(B);
    if (a.invitedAt != null) return;
    const members = B.find("member", isMember);
    const memberIds = new Set(members.map((r) => r.id));

    // A motion stands with the support of two members other than its maker.
    const unsupported = [];
    for (const m of B.find("motion", (x) => x.status === "open")) {
      const supporters = B.find("support", (s) => s.motion === m.id && s.by !== m.by && memberIds.has(s.by)).length;
      if (supporters >= 2) B.put("motion", m.id, { ...m, status: "stands", agenda: 1 });
      else {
        unsupported.push(m);
        B.put("motion", m.id, { ...m, status: "unsupported" });
      }
    }

    const standing = B.find("motion", (x) => x.status === "stands" && x.agenda === 1)
      .map((x) => x.id)
      .sort();
    await ctx.call("documents.make", { kind: "agenda", about: null, data: { motions: standing } }, "agenda|invitation");
    for (const m of unsupported) await tell(ctx, B.get("member", m.by), "motion-unsupported", { about: m.id, key: m.id });
    for (const r of members) {
      await tell(ctx, r, "invitation", { key: "invitation" });
      B.put("member", r.id, { ...B.get("member", r.id), invited: true });
    }
    // Last: once this is kept, the invitation is done.
    B.put("assembly", "main", { ...a, invitedAt: ctx.now() });
    B.flush();
  },

  "assembly.remind": async (ev, ctx) => {
    const B = book(ctx.db);
    const a = asmOf(B);
    if (a.open || a.closed) return;
    for (const r of B.find("member", (x) => voter(x) && (x.attending === undefined || x.attending === null) && !x.proxy)) {
      await tell(ctx, r, "reminder", { key: "reminder" });
    }
    B.flush();
  },

  // ----- votes -----

  "vote.opened": async (ev, ctx) => {
    const B = book(ctx.db);
    const a = asmOf(B);
    const n = a.open;
    const mid = String(ev.payload.motion);
    const m = B.get("motion", mid);
    if (!n || !m || m.status !== "stands" || m.result) return;
    const listed = n === 1 ? m.agenda === 1 : (a.secondMotions ?? []).includes(mid);
    if (!listed) return;
    const vid = voteId(n, mid);
    const v = B.get("vote", vid) ?? { id: vid, meeting: n, motion: mid, attempt: 0, open: false };
    if (v.open) return;
    const attempt = v.attempt + 1;
    if (n === 1 && !quorate(B, 1)) {
      await ctx.call("hall.tell", { kind: "no-quorum", about: mid, data: {} }, `no-quorum|${ev.id}`);
      B.put("vote", vid, { ...v, attempt, open: false });
    } else {
      B.put("vote", vid, { ...v, attempt, open: true });
    }
    B.flush();
  },

  "ballot.cast": async (ev, ctx) => {
    const B = book(ctx.db);
    const n = asmOf(B).open;
    const mid = String(ev.payload.motion);
    const by = String(ev.payload.by);
    const who = String(ev.payload.for);
    const choice = ev.payload.choice;
    const m = B.get("motion", mid);
    const v = n ? B.get("vote", voteId(n, mid)) : undefined;
    const prev = v ? B.get("ballot", ballotId(n, mid, v.attempt, who)) : undefined;
    if (prev && prev.by === by && prev.choice === choice) return; // the same ballot, reported again

    const byRec = B.get("member", by);
    const forRec = B.get("member", who);
    const ownOrProxy = by === who || (forRec?.proxy?.to === by && !arrivedIn(forRec, n));
    const ok =
      !!v?.open &&
      isMember(byRec) &&
      !!byRec.inRoom &&
      voter(forRec) &&
      m?.about !== who &&
      ownOrProxy &&
      !prev &&
      CHOICES.includes(choice);
    if (!ok) {
      await ctx.call("hall.tell", { kind: "ballot-refused", about: mid, data: { by, for: who } }, `ballot|${ev.id}`);
      return;
    }
    B.put("ballot", ballotId(n, mid, v.attempt, who), { meeting: n, motion: mid, attempt: v.attempt, for: who, by, choice });
    B.flush();
  },

  "vote.closed": async (ev, ctx) => {
    const B = book(ctx.db);
    const n = asmOf(B).open;
    if (!n) return;
    const v = B.get("vote", voteId(n, String(ev.payload.motion)));
    if (!v?.open) return;
    await closeVote(ctx, B, ev.id, n, v);
    B.flush();
  },

  // ----- minutes -----

  "minutes.corrected": async (ev, ctx) => {
    const B = book(ctx.db);
    const n = asmOf(B).closed;
    if (!n) return;
    const mn = B.get("minutes", String(n));
    if (!mn || mn.signed || mn.lastText === ev.payload.text) return;
    const version = mn.version + 1;
    await ctx.call("documents.make", { kind: "minutes", about: null, data: { results: resultsOf(B, n) } }, `minutes|${n}|${version}`);
    await ctx.call("office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign-minutes|${n}|${version}|1`);
    ctx.later(`sign-again|${n}`, ctx.now() + 14 * DAY, "assembly.sign-again", { meeting: n });
    B.put("minutes", String(n), { ...mn, version, asks: 1, lastText: ev.payload.text });
    B.flush();
  },

  "assembly.sign-again": async (ev, ctx) => {
    const B = book(ctx.db);
    const n = Number(ev.payload.meeting);
    const mn = B.get("minutes", String(n));
    if (!mn || mn.signed) return;
    const asks = mn.asks + 1;
    await ctx.call("office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign-minutes|${n}|${mn.version}|${asks}`);
    ctx.later(`sign-again|${n}`, ctx.now() + 14 * DAY, "assembly.sign-again", { meeting: n });
    B.put("minutes", String(n), { ...mn, asks });
    B.flush();
  },

  "minutes.signed": async (ev, ctx) => {
    const B = book(ctx.db);
    const n = asmOf(B).closed;
    if (!n) return;
    const mn = B.get("minutes", String(n));
    if (!mn || mn.signed) return;
    await toAll(ctx, B, "minutes", { key: String(n) });
    for (const m of B.find("motion", (x) => x.result?.meeting === n && x.result.passed && !x.done)) {
      const resp = m.responsible ? B.get("member", m.responsible) : undefined;
      if (isMember(resp)) {
        await tell(ctx, resp, "your-task", { about: m.id, key: m.id });
        ctx.later(`task-check|${m.id}`, ctx.now() + 60 * DAY, "assembly.task-check", { motion: m.id });
        B.put("motion", m.id, { ...m, task: "assigned" });
      } else {
        await ctx.call("office.task", { kind: "find-responsible", member: null, about: m.id, data: {} }, `find-responsible|${m.id}`);
        B.put("motion", m.id, { ...m, task: "reassigned" });
      }
    }
    ctx.cancelLater(`sign-again|${n}`);
    B.put("minutes", String(n), { ...mn, signed: true });
    B.flush();
  },

  "task.done": async (ev, ctx) => {
    const B = book(ctx.db);
    const m = B.get("motion", String(ev.payload.motion));
    if (!m || !m.result?.passed || m.done) return;
    B.put("motion", m.id, { ...m, done: true });
    B.flush();
  },

  "assembly.task-check": async (ev, ctx) => {
    const B = book(ctx.db);
    const m = B.get("motion", String(ev.payload.motion));
    if (!m || m.done || m.task !== "assigned") return;
    const resp = m.responsible ? B.get("member", m.responsible) : undefined;
    await tell(ctx, resp, "task-overdue", { about: m.id, key: m.id });
  },
};
