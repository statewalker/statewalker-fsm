// rules.mjs: the general assembly of Tarn Hollow Community Energy.
//
// Every rule here is a pure function of the facts. The state is rebuilt from
// the facts in the order they were heard (fact.n), with fact.at as the time.
// Each act gets a stable id built from fact numbers and member ids, so that a
// fact reported twice, or replayed after a stop, never does anything twice.

const DAY = 864e5;

export const rules = [
  function assembly(facts, now) {
    return plan(facts, now);
  },
];

// ---------------------------------------------------------------- the pass

function plan(facts) {
  const meeting = facts.find((f) => f.type === "meeting.called");
  const W = {
    D: meeting ? Number(meeting.payload.date) : undefined,
    T: undefined,
    members: new Map(), // id -> { id, email, joinAt, leftAt, feeAt }
    sess: [], // sittings: { openAt, openN, closeAt, closeN, anchorAt, anchorN, signedAt }
    inSession: false,
    presence: new Map(), // member -> in the room now
    sleep: new Map(), // member -> sitting number of their last arrival
    att: new Map(), // member -> [{ at, coming }]
    proxy: new Map(), // giver -> { holder, n } accepted and standing
    proxyHist: new Map(), // giver -> [{ at, holder }] (holder null = none)
    motions: new Map(),
    supports: [], // { motion, by, at }
    taskDone: new Map(), // motion -> at
    results: [], // { session, motion, passed }
    out: [],
    frozen: false,
  };
  if (W.D !== undefined) {
    W.T = {
      late: W.D - 28 * DAY,
      inv: W.D - 21 * DAY,
      change: W.D - 15 * DAY,
      remind: W.D - 7 * DAY,
      proxy: W.D - 2 * DAY,
      proxy2: W.D + 12 * DAY,
    };
  }
  for (const f of facts) {
    if (!W.T && !["member.joined", "member.left", "mail.returned"].includes(f.type)) continue;
    if (W.T && !W.frozen && f.at > W.T.inv) freeze(W);
    handle(W, f);
  }
  if (W.T) {
    if (!W.frozen) freeze(W);
    timed(W);
  }
  // Nothing goes to a member who has left, whatever was due before.
  return W.out.filter((i) => !i.member || W.members.get(i.member)?.leftAt == null);
}

// Items

function mail(W, to, kind, about, data, id) {
  const x = W.members.get(to);
  if (!x?.email) {
    return { id, member: to, call: "office.task", input: { kind: "letter", member: to, about: about ?? null, data: { kind, ...(data ?? {}) } } };
  }
  return { id, member: to, call: "mail.send", input: { to, kind, about: about ?? null, data: data ?? {} } };
}

function office(kind, member, about, data, id) {
  return { id, ...(member ? { member } : {}), call: "office.task", input: { kind, member: member ?? null, about: about ?? null, data: data ?? {} } };
}

function docs(kind, about, data, id) {
  return { id, call: "documents.make", input: { kind, about: about ?? null, data } };
}

function hall(kind, about, data, id) {
  return { id, call: "hall.tell", input: { kind, about: about ?? null, data } };
}

function later(item, at) {
  return { ...item, at };
}

function toAll(W, make) {
  for (const x of W.members.values()) if (x.leftAt == null) W.out.push(make(x.id));
}

// Helpers on the state

const alive = (W, m) => {
  const x = W.members.get(m);
  return !!x && x.leftAt == null;
};

const aliveAt = (W, m, t) => {
  const x = W.members.get(m);
  return !!x && x.joinAt <= t && (x.leftAt == null || x.leftAt > t);
};

// Has a vote now: joined before the invitation, not left, fee paid.
const entitled = (W, x) => !!x && x.leftAt == null && x.joinAt <= W.T.inv && x.feeAt != null;

// Before the meeting opens (the first, or the second), and not after it.
const canChange = (W) => !W.inSession && W.sess.length < 2;

// Number of the sitting that is on, or next.
const sessNum = (W) => (W.inSession ? W.sess.length : W.sess.length + 1);

const lastClosed = (W) => {
  for (let i = W.sess.length - 1; i >= 0; i--) if (W.sess[i].closeAt != null) return i;
  return -1;
};

const standing = (W) => [...W.motions.values()].filter((M) => M.agendaFor && !M.withdrawn).map((M) => M.id);

const resultsOf = (W, k) => W.results.filter((r) => r.session === k).map((r) => ({ motion: r.motion, passed: r.passed }));

const proxyAt = (W, m, t) => {
  let h = null;
  for (const e of W.proxyHist.get(m) ?? []) if (e.at <= t) h = e.holder;
  return h;
};

function histProxy(W, m, holder, at) {
  if (!W.proxyHist.has(m)) W.proxyHist.set(m, []);
  W.proxyHist.get(m).push({ at, holder });
}

// Quorum: a third of the members with a vote are in the room, by themselves
// or through a standing proxy held by somebody in the room.
function quorum(W) {
  const sn = sessNum(W);
  let total = 0;
  let count = 0;
  for (const x of W.members.values()) {
    if (!entitled(W, x)) continue;
    total++;
    if (W.presence.get(x.id)) {
      count++;
      continue;
    }
    const pr = W.proxy.get(x.id);
    if (pr && W.sleep.get(x.id) !== sn && W.presence.get(pr.holder)) count++;
  }
  return count * 3 >= total;
}

// Freeze the agenda as it stands at the invitation: motions with two
// supporters other than their maker. Unsupported ones are left out.
function freeze(W) {
  W.frozen = true;
  const t = W.T.inv;
  for (const M of W.motions.values()) {
    if (!M.valid || M.withdrawn) continue;
    const who = new Set(
      W.supports
        .filter((s) => s.motion === M.id && s.at <= t && s.by !== M.maker && aliveAt(W, s.by, t))
        .map((s) => s.by)
    );
    if (who.size >= 2) M.agendaFor = 1;
    else M.unsupported = true;
  }
}

// A withdrawal that is in effect. After the invitation, all members hear of it.
function withdrawNow(W, M, f) {
  M.withdrawn = true;
  if (M.agendaFor && f.at > W.T.inv) toAll(W, (m) => mail(W, m, "motion-withdrawn", M.id, {}, `wd:${f.n}:${m}`));
}

// ---------------------------------------------------------- each fact

function handle(W, f) {
  const p = f.payload ?? {};
  switch (f.type) {
    case "member.joined": {
      if (!W.members.has(p.member)) {
        W.members.set(p.member, { id: p.member, email: p.email || null, joinAt: f.at, leftAt: null, feeAt: null });
      }
      return;
    }

    case "member.left": {
      const x = W.members.get(p.member);
      if (!x || x.leftAt != null) return;
      x.leftAt = f.at;
      W.presence.set(p.member, false);
      if (W.proxy.delete(p.member)) histProxy(W, p.member, null, f.at);
      for (const [giver, pr] of [...W.proxy]) {
        if (pr.holder !== p.member || !canChange(W)) continue;
        W.proxy.delete(giver);
        histProxy(W, giver, null, f.at);
        W.out.push(mail(W, giver, "proxy-void", null, {}, `void:${pr.n}`));
      }
      for (const M of W.motions.values()) {
        if (M.maker === p.member && M.valid && !M.withdrawn && !M.decided) withdrawNow(W, M, f);
      }
      return;
    }

    case "fee.paid": {
      const x = W.members.get(p.member);
      if (x && x.feeAt == null) x.feeAt = f.at;
      return;
    }

    case "motion.sent": {
      if (W.motions.has(p.motion) || !alive(W, p.by)) return;
      const valid = f.at <= W.T.late;
      W.motions.set(p.motion, {
        id: p.motion,
        maker: p.by,
        text: p.text,
        responsible: p.responsible,
        about: p.about ?? null,
        changesArticles: !!p.changesArticles,
        valid,
        withdrawn: false,
        decided: false,
        passed: false,
        agendaFor: 0,
        unsupported: false,
        vote: null,
      });
      if (!valid) W.out.push(mail(W, p.by, "motion-late", p.motion, {}, `late:${p.motion}`));
      return;
    }

    case "motion.supported": {
      W.supports.push({ motion: p.motion, by: p.by, at: f.at });
      return;
    }

    case "motion.changed": {
      const M = W.motions.get(p.motion);
      if (!M || !M.valid || M.withdrawn || M.decided || p.by !== M.maker || p.text === M.text) return;
      if (f.at <= W.T.inv) {
        M.text = p.text;
        return;
      }
      if (!M.agendaFor) return;
      if (f.at > W.T.change) {
        W.out.push(mail(W, M.maker, "change-too-late", M.id, {}, `ctl:${f.n}`));
        return;
      }
      M.text = p.text;
      W.out.push(docs("agenda", null, { motions: standing(W) }, `doc:agenda:${f.n}`));
      toAll(W, (m) => mail(W, m, "agenda-changed", M.id, {}, `chg:${f.n}:${m}`));
      return;
    }

    case "motion.withdrawn": {
      const M = W.motions.get(p.motion);
      if (!M || !M.valid || M.withdrawn || M.decided || p.by !== M.maker || !canChange(W)) return;
      withdrawNow(W, M, f);
      return;
    }

    case "motion.takenOver": {
      const M = W.motions.get(p.motion);
      if (!M || !M.valid || !M.withdrawn || M.decided || !canChange(W) || p.by === M.maker) return;
      if (!W.supports.some((s) => s.motion === M.id && s.by === p.by && s.at <= f.at)) return;
      if (!alive(W, p.by)) return;
      M.maker = p.by;
      M.withdrawn = false;
      if (M.agendaFor && f.at > W.T.inv) toAll(W, (m) => mail(W, m, "motion-stands", M.id, {}, `st:${f.n}:${m}`));
      return;
    }

    case "mail.returned": {
      if (alive(W, p.member)) W.out.push(office("telephone", p.member, null, {}, `tel:${p.member}`));
      return;
    }

    case "attendance.said": {
      if (!W.att.has(p.member)) W.att.set(p.member, []);
      W.att.get(p.member).push({ at: f.at, coming: p.coming });
      return;
    }

    case "proxy.given": {
      if (!alive(W, p.from)) return;
      const deadline = W.sess.length === 0 ? W.T.proxy : W.inSession ? -Infinity : W.T.proxy2;
      let refuse = f.at > deadline || p.to === p.from || !alive(W, p.to);
      if (!refuse) {
        refuse = [...W.proxy].filter(([g, pr]) => pr.holder === p.to && g !== p.from).length >= 2;
      }
      if (refuse) {
        W.out.push(mail(W, p.from, "proxy-refused", null, {}, `pref:${f.n}`));
        return;
      }
      W.proxy.set(p.from, { holder: p.to, n: f.n });
      histProxy(W, p.from, p.to, f.at);
      W.out.push(mail(W, p.from, "proxy-accepted", null, {}, `pacc:${f.n}`));
      return;
    }

    case "proxy.takenBack": {
      if (canChange(W) && W.proxy.delete(p.from)) histProxy(W, p.from, null, f.at);
      return;
    }

    case "meeting.opened": {
      if (W.inSession || W.sess.length >= 2) return;
      W.sess.push({ openAt: f.at, openN: f.n, closeAt: null, closeN: null, anchorAt: null, anchorN: null, signedAt: null });
      W.inSession = true;
      return;
    }

    case "member.arrived": {
      if (!alive(W, p.member)) return;
      W.presence.set(p.member, true);
      W.sleep.set(p.member, sessNum(W));
      return;
    }

    case "member.wentHome": {
      W.presence.set(p.member, false);
      return;
    }

    case "vote.opened": {
      const M = W.motions.get(p.motion);
      const num = sessNum(W);
      if (!W.inSession || !M || !M.valid || M.withdrawn || M.decided || M.vote || M.agendaFor !== num) return;
      if (num === 1 && !quorum(W)) {
        W.out.push(hall("no-quorum", M.id, {}, `nq:${f.n}`));
        return;
      }
      M.vote = { casts: new Map() };
      return;
    }

    case "ballot.cast": {
      const M = W.motions.get(p.motion);
      const by = p.by;
      const forM = p.for ?? p.by;
      const sn = sessNum(W);
      let ok =
        !!M &&
        !!M.vote &&
        ["yes", "no", "abstain"].includes(p.choice) &&
        W.presence.get(by) === true &&
        entitled(W, W.members.get(forM)) &&
        M.about !== forM &&
        !M.vote.casts.has(forM);
      if (ok && forM !== by) {
        const pr = W.proxy.get(forM);
        ok = !!pr && pr.holder === by && W.sleep.get(forM) !== sn;
      }
      if (ok) M.vote.casts.set(forM, p.choice);
      else W.out.push(hall("ballot-refused", p.motion, { by, for: forM }, `bref:${f.n}`));
      return;
    }

    case "vote.closed": {
      const M = W.motions.get(p.motion);
      if (!M || !M.vote) return;
      const V = M.vote;
      M.vote = null;
      if (sessNum(W) === 1 && !quorum(W)) {
        W.out.push(hall("no-quorum", M.id, {}, `nq:${f.n}`));
        return;
      }
      let yes = 0;
      let no = 0;
      let abstain = 0;
      for (const c of V.casts.values()) {
        if (c === "yes") yes++;
        else if (c === "no") no++;
        else abstain++;
      }
      const passed = yes > no && (!M.changesArticles || (yes >= 1 && 4 * yes >= 3 * (yes + no)));
      M.decided = true;
      M.passed = passed;
      W.results.push({ session: sessNum(W), motion: M.id, passed });
      const data = { yes, no, abstain, passed };
      W.out.push(docs("result", M.id, data, `doc:res:${f.n}`));
      W.out.push(hall("result", M.id, data, `hall:res:${f.n}`));
      return;
    }

    case "meeting.closed": {
      if (!W.inSession) return;
      const s = W.sess[W.sess.length - 1];
      s.closeAt = f.at;
      s.closeN = f.n;
      W.inSession = false;
      for (const k of W.presence.keys()) W.presence.set(k, false);
      for (const M of W.motions.values()) M.vote = null;
      const num = W.sess.length;
      if (num === 1) {
        const carried = [...W.motions.values()].filter((M) => M.agendaFor === 1 && !M.withdrawn && !M.decided);
        for (const M of carried) M.agendaFor = 2;
        if (carried.length) {
          const ids = carried.map((M) => M.id);
          toAll(W, (m) => mail(W, m, "second-invitation", null, { motions: ids }, `sinv:${f.n}:${m}`));
        }
      }
      W.out.push(docs("minutes", null, { results: resultsOf(W, num) }, `doc:min:${f.n}`));
      W.out.push(office("sign-minutes", null, null, {}, `sign:${f.n}`));
      s.anchorAt = f.at;
      s.anchorN = f.n;
      return;
    }

    case "minutes.corrected": {
      const L = lastClosed(W);
      if (L < 0 || W.sess[L].signedAt != null) return;
      const s = W.sess[L];
      s.anchorAt = f.at;
      s.anchorN = f.n;
      W.out.push(docs("minutes", null, { results: resultsOf(W, L + 1) }, `doc:min:${f.n}`));
      W.out.push(office("sign-minutes", null, null, {}, `sign:${f.n}`));
      return;
    }

    case "minutes.signed": {
      const L = lastClosed(W);
      if (L < 0 || W.sess[L].signedAt != null) return;
      const s = W.sess[L];
      s.signedAt = f.at;
      toAll(W, (m) => mail(W, m, "minutes", null, {}, `mins:${s.closeN}:${m}`));
      for (const r of W.results) {
        if (r.session !== L + 1 || !r.passed) continue;
        const M = W.motions.get(r.motion);
        if (alive(W, M.responsible)) W.out.push(mail(W, M.responsible, "your-task", M.id, {}, `task:${M.id}`));
      }
      return;
    }

    case "task.done": {
      if (!W.taskDone.has(p.motion)) W.taskDone.set(p.motion, f.at);
      return;
    }

    default:
      return;
  }
}

// What is due at a time of its own: the agenda, the invitations, the
// reminder, the chasing of the chair, the tasks.
function timed(W) {
  const T = W.T;

  // The invitation goes out at T.inv: agenda first, then the mails.
  W.out.push(later(docs("agenda", null, { motions: [...W.motions.values()].filter((M) => M.agendaFor === 1).map((M) => M.id) }, "doc:agenda:1"), T.inv));
  for (const M of W.motions.values()) {
    if (M.unsupported && M.valid) W.out.push(later(mail(W, M.maker, "motion-unsupported", M.id, {}, `unsup:${M.id}`), T.inv));
  }
  for (const x of W.members.values()) {
    if (x.leftAt != null) continue;
    W.out.push(later(mail(W, x.id, "invitation", null, {}, `inv:${x.id}`), Math.max(T.inv, x.joinAt)));
  }

  // The reminder, seven days before, to those with a vote who have said nothing and given no proxy.
  for (const x of W.members.values()) {
    if (!aliveAt(W, x.id, T.remind) || !entitledAt(W, x, T.remind)) continue;
    if ((W.att.get(x.id) ?? []).some((a) => a.at <= T.remind)) continue;
    if (proxyAt(W, x.id, T.remind) != null) continue;
    W.out.push(later(mail(W, x.id, "reminder", null, {}, `rem:${x.id}`), T.remind));
  }

  // The chair is asked again every 14 days until the minutes are signed.
  W.sess.forEach((s, L) => {
    if (s.closeAt == null) return;
    if (s.signedAt == null) {
      for (let j = 1; j <= 40; j++) {
        W.out.push(later(office("sign-minutes", null, null, {}, `sign:${s.anchorN}:${j}`), s.anchorAt + 14 * DAY * j));
      }
    }
    for (const r of W.results) {
      if (r.session !== L + 1 || !r.passed) continue;
      const M = W.motions.get(r.motion);
      const td = W.taskDone.get(M.id);
      if (s.signedAt != null) {
        const due = s.signedAt + 60 * DAY;
        if (td == null || td > due) W.out.push(later(mail(W, M.responsible, "task-overdue", M.id, {}, `over:${M.id}`), due));
      }
      const R = W.members.get(M.responsible);
      if (R && R.leftAt != null) {
        const at = Math.max(R.leftAt, s.closeAt);
        if (td == null || td > at) W.out.push(later(office("find-responsible", null, M.id, {}, `find:${M.id}`), at));
      }
    }
  });
}

// Has a vote at time t, judged from the facts up to then.
function entitledAt(W, x, t) {
  return x.joinAt <= W.T.inv && x.feeAt != null && x.feeAt <= t && (x.leftAt == null || x.leftAt > t);
}
