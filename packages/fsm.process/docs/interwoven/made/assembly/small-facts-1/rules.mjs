// rules.mjs — the general assembly of Tarn Hollow Community Energy (see source.md).
//
// Everything is derived from the list of facts. One scan of the facts gives the
// state and every act that is due from the facts (each with a stable id, so a
// repeat is a no-op). Acts that wait for the clock (invitation, reminder, the
// sign-minutes asks, task-overdue) are given with their `at`; they are rebuilt
// each time the host asks, so what is sent is always what is true at that time.

const DAY = 864e5;
const CHOICES = ["yes", "no", "abstain"];
const str = (x) => (x === undefined || x === null ? null : String(x));

function compute(facts, now) {
  const called = facts.find((f) => f.type === "meeting.called");
  const date = called ? Number(called.payload.date) : null;

  const S = {
    members: new Map(), // id -> { joined, email, leftAt }
    fee: new Map(), // id -> at
    presence: new Set(), // in the room now
    sitting: new Map(), // id -> sitting in which they last arrived
    attend: new Map(), // id -> said coming?
    motions: new Map(), // id -> motion
    inv: null, // Set of members with a vote at this meeting (frozen at the invitation)
    invMotions: [], // motions on the agenda
    carried: new Set(), // motions carried to the second meeting
    active: new Map(), // giver -> { to, n }
    lastGiven: new Map(), // giver -> holder of their last given proxy
    decided: new Map(), // motion -> { k, passed, n }
    open: new Map(), // motion -> { cast: Map, seen: Set }
    done: new Map(), // motion -> at
    signed: new Map(), // meeting index -> at
    ver: new Map(), // meeting index -> { v, at }
    phase: 0, // 0 before first open, 1 first open, 2 first closed, 3 second open, 4 second closed
    closes: 0,
    gen: 0, // counts vote and meeting events, for de-duplicating ballots
    seen: new Set(),
    out: [],
  };

  const isMember = (m) => {
    const r = S.members.get(m);
    return !!r && r.joined === true && r.leftAt === undefined;
  };
  const memberIds = () => [...S.members].filter(([, r]) => r.joined && r.leftAt === undefined).map(([m]) => m);
  const isVoter = (v) => !!S.inv && S.inv.has(v) && isMember(v) && S.fee.has(v);
  const sitting = () => S.closes + 1;
  const emit = (i) => S.out.push(i);

  const mail = (id, at, m, kind, about, data = {}) => {
    const r = S.members.get(m);
    if (!r || !r.joined) return;
    if (r.email) emit({ id, at, member: m, call: "mail.send", input: { to: m, kind, about: about ?? null, data } });
    else
      emit({
        id,
        at,
        member: m,
        call: "office.task",
        input: { kind: "letter", member: m, about: about ?? null, data: { kind, ...data } },
      });
  };
  const mailAll = (prefix, at, kind, about, data = {}) => {
    for (const m of memberIds()) mail(`${prefix}:${m}`, at, m, kind, about, data);
  };
  const task = (id, at, kind, member, about, data = {}) =>
    emit({ id, at, member: member ?? null, call: "office.task", input: { kind, member: member ?? null, about: about ?? null, data } });
  const hall = (id, at, kind, about, data = {}) =>
    emit({ id, at, member: null, call: "hall.tell", input: { kind, about: about ?? null, data } });
  const doc = (id, at, kind, about, data) =>
    emit({ id, at, member: null, call: "documents.make", input: { kind, about: about ?? null, data } });

  const agendaList = () => S.invMotions.filter((id) => !S.motions.get(id)?.withdrawn);
  const minutes = (k, v, at) => {
    const results = [...S.decided].filter(([, r]) => r.k === k).map(([motion, r]) => ({ motion, passed: r.passed }));
    doc(`min:${k}:${v}`, at, "minutes", null, { results });
  };

  const withdraw = (M, f) => {
    M.withdrawn = true;
    if (S.inv) mailAll(`wd:${f.n}`, f.at, "motion-withdrawn", M.id);
  };

  const quorum = () => {
    const voters = [...(S.inv ?? [])].filter(isVoter);
    const sit = sitting();
    let count = 0;
    for (const v of voters) {
      if (S.presence.has(v)) {
        count++;
        continue;
      }
      const a = S.active.get(v);
      if (a && S.sitting.get(v) !== sit && S.presence.has(a.to)) count++;
    }
    return { count, total: voters.length };
  };

  const ballotProblem = (v, M, by, fr, ch) => {
    if (!v) return "no vote open";
    if (!CHOICES.includes(ch)) return "choice";
    if (!S.presence.has(by)) return "not in room";
    if (!isVoter(fr)) return "no vote";
    if (M && M.about === fr) return "about";
    if (v.cast.has(fr)) return "cast";
    if (by !== fr) {
      const a = S.active.get(fr);
      if (!a || a.to !== by || S.sitting.get(fr) === sitting()) return "proxy";
    }
    return null;
  };

  // ---- the facts, in order
  for (const f of facts) {
    const p = f.payload ?? {};
    const at = f.at;
    const locked = S.phase === 1 || S.phase === 3 || S.phase === 4;
    switch (f.type) {
      case "member.joined": {
        const id = str(p.member);
        let r = S.members.get(id);
        if (!r) S.members.set(id, (r = {}));
        if (r.joined || r.leftAt !== undefined) break;
        Object.assign(r, { joined: true, email: p.email ?? null, at });
        if (S.inv) mail(`inv:${id}`, at, id, "invitation");
        break;
      }
      case "member.left": {
        const id = str(p.member);
        let r = S.members.get(id);
        if (!r) S.members.set(id, (r = {}));
        if (r.leftAt !== undefined) break;
        r.leftAt = at;
        for (const M of S.motions.values()) if (M.maker === id && !M.withdrawn && !M.dead) withdraw(M, f);
        if (S.phase === 0 || S.phase === 2)
          for (const [g, a] of [...S.active])
            if (a.to === id) {
              S.active.delete(g);
              S.lastGiven.delete(g);
              mail(`pv:${a.n}`, at, g, "proxy-void");
            }
        S.presence.delete(id);
        break;
      }
      case "fee.paid": {
        const id = str(p.member);
        if (!S.fee.has(id)) S.fee.set(id, at);
        break;
      }
      case "motion.sent": {
        const id = str(p.motion);
        if (S.motions.has(id) || !isMember(str(p.by))) break;
        const M = {
          id,
          maker: str(p.by),
          title: p.title,
          text: p.text,
          art: !!p.changesArticles,
          about: str(p.about),
          resp: str(p.responsible),
          at,
          sup: new Set(),
          withdrawn: false,
          dead: false,
          onAgenda: false,
        };
        S.motions.set(id, M);
        if (date !== null && at > date - 28 * DAY) {
          M.dead = true;
          mail(`late:${id}`, at, M.maker, "motion-late", id);
        }
        break;
      }
      case "motion.supported": {
        const M = S.motions.get(str(p.motion));
        const by = str(p.by);
        if (M && !M.dead && by !== M.maker && isMember(by)) M.sup.add(by);
        break;
      }
      case "motion.changed": {
        const M = S.motions.get(str(p.motion));
        if (!M || M.dead || str(p.by) !== M.maker) break;
        if (S.inv && at > date - 15 * DAY) {
          mail(`ctl:${f.n}`, at, M.maker, "change-too-late", M.id);
          break;
        }
        M.text = p.text;
        if (S.inv) {
          doc(`agenda:${f.n}`, at, "agenda", null, { motions: agendaList() });
          mailAll(`agch:${f.n}`, at, "agenda-changed", M.id);
        }
        break;
      }
      case "motion.withdrawn": {
        const M = S.motions.get(str(p.motion));
        if (!M || M.dead || M.withdrawn || locked || str(p.by) !== M.maker) break;
        withdraw(M, f);
        break;
      }
      case "motion.takenOver": {
        const M = S.motions.get(str(p.motion));
        const by = str(p.by);
        if (!M || M.dead || !M.withdrawn || locked || by === M.maker || !M.sup.has(by) || !isMember(by)) break;
        if (S.inv && !M.onAgenda) break;
        M.maker = by;
        M.withdrawn = false;
        M.sup.delete(by);
        if (S.inv) mailAll(`stands:${f.n}`, at, "motion-stands", M.id);
        break;
      }
      case "mail.returned": {
        const id = str(p.member);
        if (isMember(id)) task(`tel:${id}`, at, "telephone", id, null);
        break;
      }
      case "attendance.said": {
        const id = str(p.member);
        if (isMember(id)) S.attend.set(id, !!p.coming);
        break;
      }
      case "proxy.given": {
        if (date === null) break;
        const from = str(p.from);
        const to = str(p.to);
        if (!isMember(from) || S.lastGiven.get(from) === to) break;
        S.lastGiven.set(from, to);
        let deadline = -Infinity;
        if (S.phase === 0) deadline = date - 2 * DAY;
        if (S.phase === 2) deadline = date + 12 * DAY; // the second meeting is 14 days after the first
        let ok = at <= deadline && from !== to && isMember(to);
        if (ok) ok = [...S.active].filter(([g, a]) => a.to === to && g !== from).length < 2;
        if (ok) S.active.set(from, { to, n: f.n });
        mail(ok ? `pa:${f.n}` : `pr:${f.n}`, at, from, ok ? "proxy-accepted" : "proxy-refused");
        break;
      }
      case "proxy.takenBack": {
        const from = str(p.from);
        if (locked) break;
        S.active.delete(from);
        S.lastGiven.delete(from);
        break;
      }
      case "meeting.opened": {
        if (S.phase === 0 || S.phase === 2) S.phase++;
        break;
      }
      case "member.arrived": {
        const id = str(p.member);
        if (isMember(id)) {
          S.presence.add(id);
          S.sitting.set(id, sitting());
        }
        break;
      }
      case "member.wentHome": {
        S.presence.delete(str(p.member));
        break;
      }
      case "vote.opened": {
        const id = str(p.motion);
        const M = S.motions.get(id);
        S.gen++;
        if (!M || M.dead || M.withdrawn || S.open.has(id) || S.decided.has(id)) break;
        if (S.phase === 1 ? !M.onAgenda : S.phase === 3 ? !S.carried.has(id) : true) break;
        if (S.phase === 1) {
          const q = quorum();
          if (q.count * 3 < q.total) {
            hall(`nq:${f.n}`, at, "no-quorum", id);
            break;
          }
        }
        S.open.set(id, { cast: new Map(), seen: new Set() });
        break;
      }
      case "ballot.cast": {
        const id = str(p.motion);
        const v = S.open.get(id);
        const M = S.motions.get(id);
        const by = str(p.by);
        const fr = str(p.for);
        const ch = p.choice;
        const dk = `${id}|${S.gen}|${by}|${fr}|${ch}`;
        if (S.seen.has(dk)) break;
        S.seen.add(dk);
        if (ballotProblem(v, M, by, fr, ch)) hall(`bf:${f.n}`, at, "ballot-refused", id, { by, for: fr });
        else v.cast.set(fr, ch);
        break;
      }
      case "vote.closed": {
        const id = str(p.motion);
        const v = S.open.get(id);
        const M = S.motions.get(id);
        S.gen++;
        if (!v || !M) break;
        if (S.phase === 1) {
          const q = quorum();
          if (q.count * 3 < q.total) {
            hall(`nq:${f.n}`, at, "no-quorum", id);
            S.open.delete(id);
            break;
          }
        }
        let yes = 0;
        let no = 0;
        let abstain = 0;
        for (const c of v.cast.values()) {
          if (c === "yes") yes++;
          else if (c === "no") no++;
          else abstain++;
        }
        const passed = M.art ? yes >= 1 && 4 * yes >= 3 * (yes + no) : yes > no;
        const data = { yes, no, abstain, passed };
        S.decided.set(id, { k: sitting(), passed, n: f.n });
        S.open.delete(id);
        doc(`res:${f.n}`, at, "result", id, data);
        hall(`hr:${f.n}`, at, "result", id, data);
        break;
      }
      case "meeting.closed": {
        if (S.phase !== 1 && S.phase !== 3) break;
        S.phase++;
        S.closes++;
        S.presence.clear();
        S.open.clear();
        S.gen++;
        const k = S.closes;
        S.ver.set(k, { v: 0, at });
        minutes(k, 0, at);
        if (k === 1) {
          const left = [...S.motions.values()]
            .filter((M) => M.onAgenda && !M.dead && !M.withdrawn && !S.decided.has(M.id))
            .map((M) => M.id);
          if (left.length) {
            S.carried = new Set(left);
            mailAll(`sec:${f.n}`, at, "second-invitation", null, { motions: left });
          }
        }
        break;
      }
      case "minutes.corrected": {
        const k = S.closes;
        if (k < 1 || S.signed.has(k)) break;
        const v = S.ver.get(k).v + 1;
        S.ver.set(k, { v, at });
        minutes(k, v, at);
        break;
      }
      case "minutes.signed": {
        const k = S.closes;
        if (k < 1 || S.signed.has(k)) break;
        S.signed.set(k, at);
        mailAll(`minsent:${k}`, at, "minutes", null);
        break;
      }
      case "task.done": {
        const id = str(p.motion);
        if (!S.done.has(id)) S.done.set(id, at);
        break;
      }
      case "invitation.made": {
        // our own fact: the invitation goes out (see the clock part below)
        S.inv = new Set(p.members);
        S.invMotions = p.motions;
        for (const id of p.motions) {
          const M = S.motions.get(id);
          if (M) M.onAgenda = true;
        }
        for (const id of p.unsupported) {
          const M = S.motions.get(id);
          if (!M) continue;
          M.dead = true;
          mail(`uns:${id}`, at, M.maker, "motion-unsupported", id);
        }
        doc("agenda:invitation", at, "agenda", null, { motions: p.motions });
        for (const m of p.members) mail(`inv:${m}`, at, m, "invitation");
        break;
      }
    }
  }

  // ---- what waits for the clock (given with its time; rebuilt each time)

  if (date !== null && !S.inv) {
    const standing = [];
    const unsupported = [];
    for (const M of S.motions.values()) {
      if (M.dead || M.withdrawn || !isMember(M.maker)) continue;
      const n = [...M.sup].filter((x) => x !== M.maker && isMember(x)).length;
      (n >= 2 ? standing : unsupported).push(M.id);
    }
    emit({
      id: "invitation",
      at: date - 21 * DAY,
      member: null,
      state: { type: "invitation.made", payload: { members: memberIds(), motions: standing, unsupported } },
    });
  }

  if (S.inv && S.phase === 0 && date !== null) {
    const rt = date - 7 * DAY;
    for (const m of S.inv) {
      if (!isMember(m) || S.attend.has(m) || S.active.has(m)) continue;
      if (now >= rt && !isVoter(m)) continue;
      mail(`rem:${m}`, rt, m, "reminder");
    }
  }

  const k = S.closes;
  if (k >= 1 && !S.signed.has(k)) {
    const { v, at: verAt } = S.ver.get(k);
    const pre = `sign:${k}:${v}:`;
    const asks = facts.filter(
      (f) => (f.type === "did:office.task") && String(f.payload?.id ?? "").startsWith(pre),
    );
    const j = asks.length;
    const at = j === 0 ? verAt : Math.max(...asks.map((f) => f.at)) + 14 * DAY;
    task(`${pre}${j}`, at, "sign-minutes", null, null);
  }

  for (const M of S.motions.values()) {
    const res = S.decided.get(M.id);
    if (!res || !res.passed) continue;
    const r = S.members.get(M.resp);
    if (!r || !r.joined) continue;
    const doneAt = S.done.get(M.id);
    const left = r.leftAt;
    if (left !== undefined && !(doneAt !== undefined && doneAt <= left)) task(`fr:${M.id}`, left, "find-responsible", null, M.id);
    const signedAt = S.signed.get(res.k);
    if (signedAt !== undefined) mail(`task:${M.id}`, signedAt, M.resp, "your-task", M.id);
    const sent = facts.find(
      (f) => (f.type === "did:mail.send" || f.type === "did:office.task") && f.payload?.id === `task:${M.id}`,
    );
    if (sent && doneAt === undefined) mail(`od:${M.id}`, sent.at + 60 * DAY, M.resp, "task-overdue", M.id);
  }

  // a member who has left gets nothing more
  return S.out.filter((i) => !i.member || S.members.get(i.member)?.leftAt === undefined);
}

export const rules = [(facts, now) => compute(facts, now)];
