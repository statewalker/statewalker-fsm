// scripts.mjs — the general assembly of Tarn Hollow Community Energy.
//
// One long-running script ("assembly") holds the whole process. All state lives in
// env.db. Every act outside (mail, office task, document, hall) is first written to a
// durable outbox under a stable key and then sent with that key, so a repeated send
// does nothing again. Every change of state happens inside a step, so a stop in the
// middle of anything is repaired by running again from the top.

const DAY = 864e5;
const TABLES = ["members", "motions", "meetings", "proxies", "ballots", "votes"];
const dayOf = (t) => Math.floor(t / DAY);
const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

function world(env) {
  const db = env.db;
  const now = () => env.now();
  const get = (t, id) => db.get(t, String(id));
  const put = (t, id, row) => db.put(t, String(id), row);
  const del = (t, id) => db.delete(t, String(id));
  const all = (t, test) => db.find(t, test);
  const meta = (k) => db.get("meta", k)?.v;
  const setMeta = (k, v) => db.put("meta", k, { v });
  const snap = () => JSON.stringify(TABLES.map((t) => all(t)));
  // Version of the state when the event now being applied began. Refusals are keyed by
  // it, so the same refusal reported twice (with nothing changed between) is sent once.
  let V = 0;

  // ---- members ----------------------------------------------------------
  const isMember = (m) => !!m && !!m.joined && !m.left;
  const isMemberId = (id) => isMember(get("members", id));
  const entitled = (m) => isMember(m) && !!m.inv && !!m.paid;
  const isHere = (id) => {
    const m = get("members", id);
    return isMember(m) && !!m.present;
  };
  // A proxy sleeps while its giver is in person, or arrived that day.
  const active = (m) => !m.present && m.arrivedDay !== dayOf(now());
  const proxyOf = (giver) => get("proxies", giver);

  // ---- meetings ---------------------------------------------------------
  const M1 = () => {
    const id = meta("first");
    return id ? get("meetings", id) : undefined;
  };
  const M2 = () => {
    const id = meta("first");
    return id ? get("meetings", id + "#2") : undefined;
  };
  const latest = () => M2() ?? M1();
  const isSecond = (n) => n.id.endsWith("#2");
  // Motions may still be made, withdrawn, taken over, or proxies given, until the next meeting opens.
  const windowOpen = () => {
    const l = latest();
    return !l || !l.opened;
  };
  const nextMeeting = () => {
    const l = latest();
    return l && !l.opened ? l : undefined;
  };
  const current = () => {
    const l = latest();
    return l && l.opened && !l.closed ? l : undefined;
  };
  const announced = () => !!M1()?.invited;
  const meetingsList = () => [M1(), M2()].filter(Boolean);

  // ---- outbox -----------------------------------------------------------
  const enqueue = (op, input, key) => {
    if (get("outbox", key)) return;
    const seq = (meta("seq") ?? 0) + 1;
    setMeta("seq", seq);
    put("outbox", key, { op, input, seq, sent: false });
  };
  // A mail to a member; a member with no mail address gets a letter from the office instead.
  const mail = (member, kind, about, data, key) => {
    const m = get("members", member);
    if (!isMember(m)) return;
    const d = data ?? {};
    if (m.email) enqueue("mail.send", { to: m.id, kind, about: about ?? null, data: d }, key);
    else enqueue("office.task", { kind: "letter", member: m.id, about: about ?? null, data: { ...d, kind } }, key);
  };
  const mailAll = (kind, about, data, prefix) => {
    for (const m of all("members", isMember)) mail(m.id, kind, about, data, `${prefix}:${m.id}`);
  };
  const task = (kind, member, about, data, key) =>
    enqueue("office.task", { kind, member: member ?? null, about: about ?? null, data: data ?? {} }, key);
  const doc = (kind, about, data, key) =>
    enqueue("documents.make", { kind, about: about ?? null, data: data ?? {} }, key);
  const hall = (kind, about, data, key) =>
    enqueue("hall.tell", { kind, about: about ?? null, data: data ?? {} }, key);

  // ---- motions ----------------------------------------------------------
  const motions = (test) => all("motions", test);
  const passedMotions = () => motions((x) => x.decided && x.decided.passed).sort(byId);
  const agendaIds = (mt) =>
    motions((x) => x.status === "invited" && x.agendaFor === mt.id && !x.withdrawn)
      .map((x) => x.id)
      .sort();
  const resultsOf = (id) =>
    motions((x) => x.decided && x.decided.meeting === id)
      .sort(byId)
      .map((x) => ({ motion: x.id, passed: x.decided.passed }));
  const quorum = () => {
    const vs = all("members", entitled);
    let count = 0;
    for (const v of vs) {
      if (v.present) count++;
      else {
        const pr = proxyOf(v.id);
        if (pr && active(v) && isHere(pr.holder)) count++;
      }
    }
    return { ok: count * 3 >= vs.length, count, total: vs.length };
  };

  // A motion is withdrawn by its maker (or when the maker leaves). Before the invitation
  // nobody is told; after it, all members are. If the window is closed it is dead.
  const withdraw = (mo) => {
    const wasOn = mo.status === "invited";
    mo.withdrawn = true;
    mo.rev = (mo.rev ?? 0) + 1;
    if (!windowOpen()) mo.status = "dead";
    put("motions", mo.id, mo);
    if (wasOn && announced()) mailAll("motion-withdrawn", mo.id, {}, `motion-withdrawn:${mo.id}:${mo.rev}`);
  };

  // The invitation: supported motions stand, the rest are told; agenda; invitations to everyone.
  const invite = () => {
    const f = M1();
    for (const mo of motions((x) => x.status === "sent" && !x.withdrawn)) {
      const sup = mo.supporters.filter((s) => s !== mo.by && isMemberId(s)).length;
      if (sup >= 2) {
        mo.status = "invited";
        mo.agendaFor = f.id;
      } else {
        mo.status = "out";
        mail(mo.by, "motion-unsupported", mo.id, {}, `motion-unsupported:${mo.id}`);
      }
      put("motions", mo.id, mo);
    }
    for (const m of all("members", isMember)) put("members", m.id, { ...m, inv: true });
    f.invited = true;
    put("meetings", f.id, f);
    doc("agenda", null, { motions: agendaIds(f) }, `agenda:${f.id}:1`);
    mailAll("invitation", null, {}, `invitation:${f.id}`);
  };

  const remind = () => {
    const f = M1();
    for (const m of all("members", entitled)) {
      if (m.attend || proxyOf(m.id)) continue;
      mail(m.id, "reminder", null, {}, `reminder:${f.id}:${m.id}`);
    }
    f.reminded = true;
    put("meetings", f.id, f);
  };

  const ask = (id) => {
    const m = get("meetings", id);
    m.asks += 1;
    m.lastAsk = now();
    put("meetings", id, m);
    task("sign-minutes", null, null, {}, `sign-minutes:${id}:${m.asks}`);
  };

  const overdue = (id) => {
    const mo = get("motions", id);
    mo.overdueSent = true;
    put("motions", id, mo);
    mail(mo.responsible, "task-overdue", mo.id, {}, `task-overdue:${mo.id}`);
  };

  const findResponsible = (id) => {
    const mo = get("motions", id);
    mo.findAsked = true;
    put("motions", id, mo);
    task("find-responsible", null, mo.id, {}, `find-responsible:${mo.id}`);
  };

  // ---- events -----------------------------------------------------------
  const handle = (ev) => {
    const p = ev.payload ?? {};
    switch (ev.type) {
      case "member.joined": {
        const id = String(p.member);
        const old = get("members", id);
        if (old?.joined || old?.left) return;
        put("members", id, {
          ...(old ?? {}),
          id,
          name: p.name,
          email: p.email ?? null,
          joined: true,
          inv: false,
          paid: !!old?.paid,
          present: false,
        });
        const f = M1();
        if (f?.invited) mail(id, "invitation", null, {}, `invitation:${f.id}:${id}`);
        return;
      }
      case "member.left": {
        const m = get("members", p.member);
        if (!isMember(m)) return;
        put("members", m.id, { ...m, left: true, present: false });
        if (get("proxies", m.id)) del("proxies", m.id);
        const nx = nextMeeting();
        for (const pr of all("proxies", (x) => x.holder === m.id)) {
          del("proxies", pr.id);
          if (nx) mail(pr.id, "proxy-void", null, {}, `proxy-void:${pr.id}:${m.id}:${nx.id}`);
        }
        for (const mo of motions((x) => x.by === m.id && !x.withdrawn && !x.decided && (x.status === "sent" || x.status === "invited"))) {
          withdraw(mo);
        }
        return;
      }
      case "fee.paid": {
        const old = get("members", p.member) ?? { id: String(p.member) };
        if (old.paid) return;
        put("members", old.id, { ...old, paid: true });
        return;
      }
      case "meeting.called": {
        if (meta("first")) return;
        const id = String(p.meeting);
        put("meetings", id, {
          id,
          date: Number(p.date),
          invited: false,
          reminded: false,
          opened: false,
          closed: false,
          asks: 0,
          lastAsk: null,
          signed: false,
        });
        setMeta("first", id);
        return;
      }
      case "motion.sent": {
        const id = String(p.motion);
        if (get("motions", id) || !isMemberId(p.by)) return;
        const f = M1();
        const late = !!f && now() > f.date - 28 * DAY;
        put("motions", id, {
          id,
          by: String(p.by),
          title: p.title,
          text: p.text,
          changesArticles: !!p.changesArticles,
          about: p.about == null ? null : String(p.about),
          responsible: p.responsible == null ? null : String(p.responsible),
          receivedAt: now(),
          supporters: [],
          status: late ? "late" : "sent",
          withdrawn: false,
          rev: 0,
          textVer: 0,
          agendaFor: null,
          decided: null,
          yourTaskAt: null,
          overdueSent: false,
          done: false,
          findAsked: false,
        });
        if (late) mail(p.by, "motion-late", id, {}, `motion-late:${id}`);
        return;
      }
      case "motion.supported": {
        const mo = get("motions", p.motion);
        const by = String(p.by);
        if (!mo || mo.status !== "sent" || mo.by === by || !isMemberId(by)) return;
        if (mo.supporters.includes(by)) return;
        mo.supporters.push(by);
        put("motions", mo.id, mo);
        return;
      }
      case "motion.changed": {
        const mo = get("motions", p.motion);
        if (!mo || mo.by !== String(p.by) || mo.text === p.text) return;
        if (mo.status === "sent" && !announced()) {
          mo.text = p.text;
          put("motions", mo.id, mo);
          return;
        }
        if (mo.status !== "invited" || mo.withdrawn) return;
        const target = get("meetings", mo.agendaFor);
        if (!target) return;
        if (now() <= target.date - 15 * DAY) {
          mo.text = p.text;
          mo.textVer += 1;
          put("motions", mo.id, mo);
          doc("agenda", null, { motions: agendaIds(target) }, `agenda:${target.id}:${mo.id}:${mo.textVer}`);
          mailAll("agenda-changed", mo.id, {}, `agenda-changed:${mo.id}:${mo.textVer}`);
        } else {
          mail(mo.by, "change-too-late", mo.id, {}, `change-too-late:${mo.id}:${V}`);
        }
        return;
      }
      case "motion.withdrawn": {
        const mo = get("motions", p.motion);
        if (!mo || mo.by !== String(p.by) || mo.withdrawn || mo.decided) return;
        if (mo.status !== "sent" && mo.status !== "invited") return;
        if (!windowOpen()) return;
        withdraw(mo);
        return;
      }
      case "motion.takenOver": {
        const mo = get("motions", p.motion);
        const by = String(p.by);
        if (!mo || !mo.withdrawn || mo.by === by || mo.decided) return;
        if (mo.status !== "sent" && mo.status !== "invited") return;
        if (!windowOpen() || !mo.supporters.includes(by) || !isMemberId(by)) return;
        const nx = nextMeeting();
        mo.by = by;
        mo.withdrawn = false;
        mo.rev += 1;
        mo.supporters = mo.supporters.filter((s) => s !== by);
        if (announced() && mo.status === "sent") {
          // withdrawn before the invitation and taken over after it: it stands for the next meeting
          mo.status = "invited";
          mo.agendaFor = nx?.id ?? null;
        }
        put("motions", mo.id, mo);
        if (announced()) mailAll("motion-stands", mo.id, {}, `motion-stands:${mo.id}:${mo.rev}`);
        return;
      }
      case "mail.returned": {
        const m = get("members", p.member);
        if (!isMember(m)) return;
        task("telephone", m.id, null, {}, `telephone:${m.id}`);
        return;
      }
      case "attendance.said": {
        const m = get("members", p.member);
        if (!isMember(m)) return;
        put("members", m.id, { ...m, attend: p.coming ? "yes" : "no" });
        return;
      }
      case "proxy.given": {
        const from = String(p.from);
        const to = String(p.to);
        const giver = get("members", from);
        if (!isMember(giver)) return;
        const refuse = () => mail(from, "proxy-refused", null, {}, `proxy-refused:${from}:${to}:${V}`);
        const nx = nextMeeting();
        if (!nx || now() > nx.date - 2 * DAY || from === to || !isMemberId(to)) return refuse();
        const old = proxyOf(from);
        if (old && old.holder === to) return;
        const held = all("proxies", (x) => x.holder === to && x.id !== from).length;
        if (held >= 2) return refuse();
        put("proxies", from, { id: from, holder: to, at: now() });
        mail(from, "proxy-accepted", null, {}, `proxy-accepted:${from}:${to}:${V}`);
        return;
      }
      case "proxy.takenBack": {
        const from = String(p.from);
        if (windowOpen() && get("proxies", from)) del("proxies", from);
        return;
      }
      case "member.arrived": {
        const m = get("members", p.member);
        if (!isMember(m) || m.present) return;
        put("members", m.id, { ...m, present: true, arrivedDay: dayOf(now()) });
        return;
      }
      case "member.wentHome": {
        const m = get("members", p.member);
        if (!isMember(m) || !m.present) return;
        put("members", m.id, { ...m, present: false });
        return;
      }
      case "meeting.opened": {
        const l = latest();
        if (!l || l.opened) return;
        l.opened = true;
        put("meetings", l.id, l);
        for (const mo of motions((x) => x.withdrawn && (x.status === "sent" || x.status === "invited") && !x.decided)) {
          mo.status = "dead";
          put("motions", mo.id, mo);
        }
        return;
      }
      case "vote.opened": {
        const n = current();
        if (!n) return;
        const mo = get("motions", p.motion);
        if (!mo || mo.status !== "invited" || mo.withdrawn || mo.decided || mo.agendaFor !== n.id) return;
        const v = get("votes", mo.id);
        if (v?.open) return;
        if (!isSecond(n) && !quorum().ok) {
          hall("no-quorum", mo.id, {}, `no-quorum:${mo.id}:${V}`);
          return;
        }
        put("votes", mo.id, { id: mo.id, meeting: n.id, attempt: (v?.attempt ?? 0) + 1, open: true });
        return;
      }
      case "ballot.cast": {
        const mo = get("motions", p.motion);
        const v = get("votes", p.motion);
        const by = String(p.by);
        const who = String(p.for ?? p.by);
        const choice = p.choice;
        // the same ballot again, as the last attempt recorded it: nothing to say
        if (v?.attempt) {
          const prev = get("ballots", `${p.motion}|${v.attempt}|${who}`);
          if (prev && prev.by === by && prev.choice === choice) return;
        }
        const refuse = () =>
          hall("ballot-refused", p.motion, { by, for: who }, `ballot-refused:${p.motion}:${by}:${who}:${choice}:${V}`);
        if (!current() || !mo || !v?.open || !["yes", "no", "abstain"].includes(choice)) return refuse();
        const fm = get("members", who);
        if (!isHere(by)) return refuse();
        if (by !== who) {
          const pr = proxyOf(who);
          if (!pr || pr.holder !== by || !fm || !active(fm)) return refuse();
        }
        if (!entitled(fm)) return refuse();
        if (mo.about === who) return refuse();
        const key = `${p.motion}|${v.attempt}|${who}`;
        if (get("ballots", key)) return refuse();
        put("ballots", key, { id: key, motion: mo.id, attempt: v.attempt, by, for: who, choice });
        return;
      }
      case "vote.closed": {
        const v = get("votes", p.motion);
        if (!v?.open) return;
        v.open = false;
        put("votes", v.id, v);
        const mo = get("motions", p.motion);
        if (!mo || mo.withdrawn || mo.status !== "invited") return;
        if (!isSecond(get("meetings", v.meeting)) && !quorum().ok) {
          hall("no-quorum", mo.id, {}, `no-quorum-close:${mo.id}:${V}`);
          return;
        }
        const bs = all("ballots", (b) => b.motion === mo.id && b.attempt === v.attempt);
        const yes = bs.filter((b) => b.choice === "yes").length;
        const no = bs.filter((b) => b.choice === "no").length;
        const abstain = bs.filter((b) => b.choice === "abstain").length;
        const passed = mo.changesArticles ? yes >= 1 && 4 * yes >= 3 * (yes + no) : yes > no;
        mo.decided = { passed, yes, no, abstain, meeting: v.meeting };
        put("motions", mo.id, mo);
        const data = { yes, no, abstain, passed };
        doc("result", mo.id, data, `result:${mo.id}`);
        hall("result", mo.id, data, `hall-result:${mo.id}`);
        return;
      }
      case "meeting.closed": {
        const n = current();
        if (!n) return;
        n.closed = true;
        n.asks = 1;
        n.lastAsk = now();
        put("meetings", n.id, n);
        for (const m of all("members", (x) => x.present)) put("members", m.id, { ...m, present: false });
        for (const v of all("votes", (x) => x.open && x.meeting === n.id)) {
          v.open = false;
          put("votes", v.id, v);
        }
        setMeta("lastClosed", n.id);
        doc("minutes", null, { results: resultsOf(n.id) }, `minutes:${n.id}:1`);
        task("sign-minutes", null, null, {}, `sign-minutes:${n.id}:1`);
        if (!isSecond(n)) {
          const carry = motions((x) => x.status === "invited" && x.agendaFor === n.id && !x.withdrawn && !x.decided)
            .map((x) => x.id)
            .sort();
          if (carry.length) {
            const id2 = n.id + "#2";
            put("meetings", id2, {
              id: id2,
              date: n.date + 14 * DAY,
              invited: true,
              reminded: true,
              opened: false,
              closed: false,
              asks: 0,
              lastAsk: null,
              signed: false,
            });
            for (const id of carry) {
              const mo = get("motions", id);
              mo.agendaFor = id2;
              put("motions", id, mo);
            }
            mailAll("second-invitation", null, { motions: carry }, `second-invitation:${id2}`);
          }
        }
        return;
      }
      case "minutes.corrected": {
        const id = meta("lastClosed");
        const n = id ? get("meetings", id) : undefined;
        if (!n || n.signed || n.correction === p.text) return;
        n.correction = p.text;
        n.asks += 1;
        n.lastAsk = now();
        put("meetings", n.id, n);
        doc("minutes", null, { results: resultsOf(n.id) }, `minutes:${n.id}:${n.asks}`);
        task("sign-minutes", null, null, {}, `sign-minutes:${n.id}:${n.asks}`);
        return;
      }
      case "minutes.signed": {
        const id = meta("lastClosed");
        const n = id ? get("meetings", id) : undefined;
        if (!n || n.signed) return;
        n.signed = true;
        put("meetings", n.id, n);
        mailAll("minutes", null, {}, `minutes-sent:${n.id}`);
        for (const mo of passedMotions().filter((x) => x.decided.meeting === n.id)) {
          if (mo.done || !isMemberId(mo.responsible)) continue;
          mo.yourTaskAt = now();
          put("motions", mo.id, mo);
          mail(mo.responsible, "your-task", mo.id, {}, `your-task:${mo.id}`);
        }
        return;
      }
      case "task.done": {
        const mo = get("motions", p.motion);
        if (!mo || mo.done) return;
        mo.done = true;
        put("motions", mo.id, mo);
        return;
      }
      default:
        return;
    }
  };

  const apply = (ev) => {
    const before = snap();
    V = meta("ver") ?? 0;
    handle(ev);
    if (snap() !== before) setMeta("ver", V + 1);
  };

  // ---- timed rules ------------------------------------------------------
  // Each step's name carries the state it changes from, so a replay never repeats it.
  const tick = async (step) => {
    const f = M1();
    if (f && !f.invited && now() >= f.date - 21 * DAY) await step.do(`invite:${f.id}`, () => invite());
    if (f && f.invited && !f.reminded && now() >= f.date - 7 * DAY) await step.do(`remind:${f.id}`, () => remind());
    for (const m of meetingsList()) {
      if (m.closed && !m.signed && m.lastAsk != null && now() >= m.lastAsk + 14 * DAY) {
        await step.do(`ask:${m.id}:${m.asks}`, () => ask(m.id));
      }
    }
    for (const mo of passedMotions()) {
      if (!mo.done && !mo.overdueSent && mo.yourTaskAt != null && isMemberId(mo.responsible) && now() >= mo.yourTaskAt + 60 * DAY) {
        await step.do(`overdue:${mo.id}`, () => overdue(mo.id));
      }
      if (!mo.done && !mo.findAsked && !isMemberId(mo.responsible)) {
        await step.do(`find:${mo.id}`, () => findResponsible(mo.id));
      }
    }
  };

  const wakeAt = () => {
    const ts = [];
    const f = M1();
    if (f && !f.invited) ts.push(f.date - 21 * DAY);
    if (f && f.invited && !f.reminded) ts.push(f.date - 7 * DAY);
    for (const m of meetingsList()) {
      if (m.closed && !m.signed && m.lastAsk != null) ts.push(m.lastAsk + 14 * DAY);
    }
    for (const mo of passedMotions()) {
      if (!mo.done && !mo.overdueSent && mo.yourTaskAt != null && isMemberId(mo.responsible)) {
        ts.push(mo.yourTaskAt + 60 * DAY);
      }
    }
    return ts.length ? Math.min(...ts) : undefined;
  };

  const flush = async (step) => {
    const pending = all("outbox", (x) => !x.sent).sort((a, b) => a.seq - b.seq);
    for (const r of pending) {
      await step.do(`out:${r.id}`, async () => {
        await env.call(r.op, r.input, r.id);
        put("outbox", r.id, { ...get("outbox", r.id), sent: true });
      });
    }
  };

  return { apply, tick, wakeAt, flush, now };
}

export const scripts = {
  async assembly(event, step, env) {
    const w = world(env);
    await step.do(`ev:${event.id}`, () => w.apply(event));
    for (;;) {
      await w.tick(step);
      await w.flush(step);
      const at = w.wakeAt();
      const until = at === undefined ? w.now() + 3650 * DAY : Math.max(at, w.now() + 1);
      const ev = await step.waitForEvent("inbox", { until });
      if (ev) await step.do(`ev:${ev.id}`, () => w.apply(ev));
    }
  },
};

/** Every event goes to the one assembly. */
export function route() {
  return [{ script: "assembly", id: "main", start: true }];
}
