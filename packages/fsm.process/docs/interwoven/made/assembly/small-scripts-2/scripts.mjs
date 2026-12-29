// scripts.mjs: the general assembly of Tarn Hollow Community Energy.
// Every event starts a short `apply` run that does its whole work in one step.
// The step first collects every outside call (each with a fixed key, so a repeat
// does nothing again) and only then writes the database, so a retry or a restart
// never sees half of a change. Timed work runs in `clock`, `minutes` and `overdue`.

const DAY = 864e5;
const d = (n) => n * DAY;

// ---------- staged database view: reads see earlier writes of this step; writes land at commit ----------

function txn(env) {
  const over = new Map();
  const key = (t, id) => JSON.stringify([t, String(id)]);
  const x = {
    now: env.now(),
    call: env.call,
    emits: [],
    get(t, id) {
      if (id === undefined || id === null) return null;
      const k = key(t, id);
      if (over.has(k)) {
        const v = over.get(k);
        return v == null ? null : structuredClone(v);
      }
      const v = env.db.get(t, id);
      return v == null ? null : structuredClone(v);
    },
    put(t, id, row) {
      over.set(key(t, id), structuredClone({ ...row, id: String(id) }));
    },
    all(t, test = () => true) {
      const rows = new Map(env.db.find(t).map((r) => [String(r.id), r]));
      for (const [k, v] of over) {
        const [tt, id] = JSON.parse(k);
        if (tt !== t) continue;
        if (v) rows.set(id, v);
        else rows.delete(id);
      }
      return [...rows.values()].map((r) => structuredClone(r)).filter(test);
    },
    commit() {
      for (const [k, v] of over) {
        const [t, id] = JSON.parse(k);
        if (v) env.db.put(t, id, v);
        else env.db.delete(t, id);
      }
    },
  };
  return x;
}

// ---------- facts ----------

const isMember = (m) => !!m && m.joinedAt != null && !m.left;
const firstOf = (x) => {
  const a = x.get("state", "assembly");
  return a ? x.get("meeting", a.first) : null;
};
// the meeting that will open next, or is open now
const currentOf = (x) => {
  const f = firstOf(x);
  if (f && !f.closed) return f;
  return x.all("meeting", (m) => m.kind === "second" && !m.closed)[0] ?? null;
};
const openOf = (x) => x.all("meeting", (m) => m.opened != null && m.closed == null)[0] ?? null;
// a motion is frozen once its meeting has opened
const openedFor = (x, mo) => {
  const mt = mo.invitedFor != null ? x.get("meeting", mo.invitedFor) : currentOf(x);
  return !!mt && mt.opened != null;
};
// has a vote: a member, paid, who joined before the first invitation
const voter = (x, m) => {
  const f = firstOf(x);
  return !!f && f.invitedAt != null && isMember(m) && m.paidAt != null && m.joinedAt <= f.invitedAt;
};
const inRoom = (x, mid, mem) => x.get("presence", `${mid} ${mem}`)?.inRoom === true;
const arrived = (x, mid, mem) => x.get("presence", `${mid} ${mem}`)?.arrived === true;

function quorum(x, mt) {
  const vs = x.all("member", (m) => voter(x, m));
  let count = 0;
  for (const v of vs) {
    if (inRoom(x, mt.id, v.id)) {
      count++;
      continue;
    }
    const p = x.get("proxy", v.id);
    // a proxy sleeps once its giver has arrived
    if (p && !arrived(x, mt.id, v.id) && inRoom(x, mt.id, p.to)) count++;
  }
  return { count, total: vs.length, ok: 3 * count >= vs.length };
}

// ---------- outside actions ----------

// a mail, or a letter from the office when the member has no mail address
async function sendTo(x, mem, kind, about, data, key) {
  const k = [kind, about ?? "", mem.id, key].join("|");
  if (mem.email) {
    await x.call("mail.send", { to: mem.id, kind, about: about ?? null, data }, `mail|${k}`);
  } else {
    await x.call("office.task", { kind: "letter", member: mem.id, about: about ?? null, data: { kind, ...data } }, `letter|${k}`);
  }
}

// withdraw a standing motion; everybody is told once it is on the agenda
async function withdraw(x, mo) {
  mo.status = "withdrawn";
  mo.wcount = (mo.wcount ?? 0) + 1;
  x.put("motion", mo.id, mo);
  if (mo.invitedFor != null) {
    for (const mem of x.all("member", isMember)) {
      await sendTo(x, mem, "motion-withdrawn", mo.id, {}, `${mo.wcount}`);
    }
  }
}

async function agenda(x, mt, key) {
  const ids = x
    .all("motion", (mo) => mo.invitedFor === mt.id && mo.status === "open")
    .map((mo) => mo.id)
    .sort();
  await x.call("documents.make", { kind: "agenda", about: null, data: { motions: ids } }, `agenda|${key}`);
}

// ---------- handlers for each event; all run inside one step ----------

const H = {
  async "member.joined"(x, p) {
    const old = x.get("member", p.member);
    if (isMember(old)) return;
    const m = {
      id: p.member,
      name: p.name ?? old?.name ?? null,
      email: p.email ?? null,
      joinedAt: x.now,
      left: false,
      paidAt: old?.paidAt ?? null,
    };
    x.put("member", m.id, m);
    const f = firstOf(x);
    if (f?.invitedAt != null) await sendTo(x, m, "invitation", null, {}, f.id);
  },

  async "member.left"(x, p) {
    const m = x.get("member", p.member);
    if (!m || m.left) return;
    m.left = true;
    x.put("member", m.id, m);
    for (const pr of x.all("presence", (r) => r.member === m.id && r.inRoom)) {
      pr.inRoom = false;
      x.put("presence", pr.id, pr);
    }
    for (const pr of x.all("proxy", (r) => r.from === m.id)) x.del("proxy", pr.from);
    const cur = currentOf(x);
    const open = cur?.opened != null;
    if (!open) {
      for (const pr of x.all("proxy", (r) => r.to === m.id)) {
        x.del("proxy", pr.from);
        const giver = x.get("member", pr.from);
        if (isMember(giver)) await sendTo(x, giver, "proxy-void", null, {}, `${pr.to}|${pr.seq}`);
      }
    }
    for (const mo of x.all("motion", (r) => r.by === m.id && r.status === "open")) await withdraw(x, mo);
    for (const mo of x.all("motion", (r) => r.responsible === m.id && r.decision?.passed && !r.taskDone)) {
      await x.call("office.task", { kind: "find-responsible", member: null, about: mo.id, data: {} }, `find|${mo.id}`);
    }
  },

  async "fee.paid"(x, p) {
    let m = x.get("member", p.member);
    if (m?.left || m?.paidAt != null) return;
    m ??= { id: p.member, name: null, email: null, joinedAt: null, left: false, paidAt: null };
    m.paidAt = x.now;
    x.put("member", m.id, m);
  },

  async "meeting.called"(x, p) {
    if (x.get("meeting", p.meeting)) return;
    const st = x.get("state", "assembly");
    if (st && !firstOf(x)?.closed) return;
    x.put("meeting", p.meeting, {
      id: p.meeting,
      date: p.date,
      kind: "first",
      invitedAt: null,
      opened: null,
      closed: null,
      asks: 0,
      lastAsk: null,
      minutesRev: 0,
      signed: false,
    });
    x.put("state", "assembly", { first: p.meeting });
  },

  async "meeting.opened"(x) {
    const cur = currentOf(x);
    if (!cur || cur.opened != null) return;
    cur.opened = x.now;
    x.put("meeting", cur.id, cur);
  },

  async "meeting.closed"(x) {
    const m = openOf(x);
    if (!m) return;
    m.closed = x.now;
    x.put("meeting", m.id, m);
    for (const pr of x.all("presence", (r) => r.meeting === m.id && r.inRoom)) {
      pr.inRoom = false;
      x.put("presence", pr.id, pr);
    }
    for (const v of x.all("vote", (r) => r.meeting === m.id && r.state === "open")) {
      v.state = "shut";
      x.put("vote", v.id, v);
    }
    const results = x
      .all("motion", (mo) => mo.decision?.meeting === m.id)
      .map((mo) => ({ motion: mo.id, passed: mo.decision.passed }));
    await x.call("documents.make", { kind: "minutes", about: null, data: { results } }, `minutes-doc|${m.id}|1`);
    await x.call("office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign|${m.id}|1`);
    m.asks = 1;
    m.lastAsk = x.now;
    m.minutesRev = 1;
    x.put("meeting", m.id, m);

    if (m.kind === "second") {
      for (const mo of x.all("motion", (r) => r.status === "open" && r.invitedFor === m.id)) {
        mo.status = "dead";
        x.put("motion", mo.id, mo);
      }
    } else if (!x.all("meeting", (r) => r.kind === "second").length) {
      const left = x
        .all("motion", (mo) => mo.status === "open" && mo.invitedFor === m.id)
        .map((mo) => mo.id)
        .sort();
      if (left.length) {
        const s = {
          id: `${m.id}#2`,
          date: m.date + d(14),
          kind: "second",
          invitedAt: null,
          opened: null,
          closed: null,
          asks: 0,
          lastAsk: null,
          minutesRev: 0,
          signed: false,
        };
        x.put("meeting", s.id, s);
        for (const id of left) {
          const mo = x.get("motion", id);
          mo.invitedFor = s.id;
          x.put("motion", id, mo);
        }
        for (const mem of x.all("member", isMember)) {
          await sendTo(x, mem, "second-invitation", null, { motions: left }, s.id);
        }
      }
    }
    x.emits.push({ type: "minutes.start", payload: { meeting: m.id }, id: `minutes-start|${m.id}` });
  },

  async "member.arrived"(x, p) {
    const cur = currentOf(x);
    if (!cur || !isMember(x.get("member", p.member))) return;
    x.put("presence", `${cur.id} ${p.member}`, { meeting: cur.id, member: p.member, inRoom: true, arrived: true });
  },

  async "member.wentHome"(x, p) {
    const cur = currentOf(x);
    if (!cur) return;
    const pr = x.get("presence", `${cur.id} ${p.member}`);
    if (!pr) return;
    pr.inRoom = false;
    x.put("presence", pr.id, pr);
  },

  async "motion.sent"(x, p) {
    if (x.get("motion", p.motion)) return;
    const maker = x.get("member", p.by);
    if (maker?.left) return;
    const cur = currentOf(x);
    const late = !!cur && x.now > cur.date - d(28);
    const mo = {
      id: p.motion,
      by: p.by,
      title: p.title ?? null,
      text: p.text ?? "",
      changesArticles: !!p.changesArticles,
      about: p.about ?? null,
      responsible: p.responsible ?? null,
      sentAt: x.now,
      status: late ? "late" : "open",
      supporters: [],
      changes: 0,
      wcount: 0,
      tcount: 0,
      invitedFor: null,
      taskDone: false,
      decision: null,
    };
    x.put("motion", mo.id, mo);
    if (late && maker) await sendTo(x, maker, "motion-late", mo.id, {}, mo.id);
  },

  async "motion.supported"(x, p) {
    const mo = x.get("motion", p.motion);
    if (!mo || !["open", "withdrawn"].includes(mo.status)) return;
    if (p.by === mo.by || mo.supporters.includes(p.by)) return;
    mo.supporters.push(p.by);
    x.put("motion", mo.id, mo);
  },

  async "motion.changed"(x, p) {
    const mo = x.get("motion", p.motion);
    if (!mo || mo.status !== "open" || p.by !== mo.by || p.text === mo.text) return;
    if (mo.invitedFor == null) {
      mo.text = p.text;
      x.put("motion", mo.id, mo);
      return;
    }
    const mt = x.get("meeting", mo.invitedFor);
    if (x.now > mt.date - d(15)) {
      const maker = x.get("member", mo.by);
      if (maker) await sendTo(x, maker, "change-too-late", mo.id, {}, p.text);
      return;
    }
    mo.text = p.text;
    mo.changes++;
    x.put("motion", mo.id, mo);
    await agenda(x, mt, `change|${mo.id}|${mo.changes}`);
    for (const mem of x.all("member", isMember)) {
      await sendTo(x, mem, "agenda-changed", mo.id, {}, `${mo.changes}`);
    }
  },

  async "motion.withdrawn"(x, p) {
    const mo = x.get("motion", p.motion);
    if (!mo || mo.status !== "open" || p.by !== mo.by || openedFor(x, mo)) return;
    await withdraw(x, mo);
  },

  async "motion.takenOver"(x, p) {
    const mo = x.get("motion", p.motion);
    if (!mo || mo.status !== "withdrawn" || p.by === mo.by) return;
    if (!mo.supporters.includes(p.by) || !isMember(x.get("member", p.by))) return;
    if (openedFor(x, mo)) return;
    mo.by = p.by;
    mo.status = "open";
    mo.tcount = (mo.tcount ?? 0) + 1;
    x.put("motion", mo.id, mo);
    if (mo.invitedFor != null) {
      for (const mem of x.all("member", isMember)) {
        await sendTo(x, mem, "motion-stands", mo.id, {}, `${mo.tcount}`);
      }
    }
  },

  async "task.done"(x, p) {
    const mo = x.get("motion", p.motion);
    if (!mo || mo.taskDone) return;
    mo.taskDone = true;
    x.put("motion", mo.id, mo);
  },

  async "mail.returned"(x, p) {
    const mem = x.get("member", p.member);
    if (!isMember(mem)) return;
    await x.call("office.task", { kind: "telephone", member: mem.id, about: null, data: {} }, `telephone|${mem.id}`);
  },

  async "attendance.said"(x, p) {
    if (!isMember(x.get("member", p.member))) return;
    x.put("attendance", p.member, { member: p.member, coming: !!p.coming });
  },

  async "proxy.given"(x, p) {
    const old = x.get("proxy", p.from);
    if (old && old.to === p.to) return;
    const giver = x.get("member", p.from);
    if (!isMember(giver)) return;
    const holder = x.get("member", p.to);
    const cur = currentOf(x);
    const holds = x.all("proxy", (r) => r.to === p.to).length;
    const refused =
      p.from === p.to || !isMember(holder) || (!!cur && x.now > cur.date - d(2)) || holds >= 2;
    if (refused) {
      await sendTo(x, giver, "proxy-refused", null, {}, `${p.to}|${cur?.id ?? ""}`);
      return;
    }
    const seq = (old?.seq ?? 0) + 1;
    x.put("proxy", p.from, { from: p.from, to: p.to, seq, at: x.now });
    await sendTo(x, giver, "proxy-accepted", null, {}, `${p.to}|${seq}`);
  },

  async "proxy.takenBack"(x, p) {
    const cur = currentOf(x);
    if (cur?.opened != null) return;
    x.del("proxy", p.from);
  },

  async "vote.opened"(x, p) {
    const mo = x.get("motion", p.motion);
    if (!mo || mo.status !== "open" || mo.invitedFor == null) return;
    const mt = x.get("meeting", mo.invitedFor);
    if (!mt || mt.opened == null || mt.closed != null) return;
    const vk = `${mt.id} ${mo.id}`;
    const v = x.get("vote", vk) ?? { meeting: mt.id, motion: mo.id, state: "shut", attempts: 0, ballots: {} };
    if (v.state === "open") return;
    v.attempts++;
    const q = quorum(x, mt);
    if (!q.ok) {
      v.state = "shut";
      x.put("vote", vk, v);
      await x.call("hall.tell", { kind: "no-quorum", about: mo.id, data: {} }, `noquorum|${vk}|open|${v.attempts}`);
      return;
    }
    v.state = "open";
    v.ballots = {};
    x.put("vote", vk, v);
  },

  async "ballot.cast"(x, p) {
    const mo = x.get("motion", p.motion);
    const mt = mo?.invitedFor != null ? x.get("meeting", mo.invitedFor) : null;
    const vk = mt ? `${mt.id} ${mo.id}` : null;
    const v = vk ? x.get("vote", vk) : null;
    const by = p.by;
    const forM = p.for ?? p.by;
    const choice = p.choice;
    const refuse = () =>
      x.call(
        "hall.tell",
        { kind: "ballot-refused", about: p.motion, data: { by, for: forM } },
        `ballot|${p.motion}|${v?.attempts ?? 0}|${by}|${forM}|${choice}`,
      );
    if (!v || v.state !== "open") return refuse();
    const prev = v.ballots[forM];
    if (prev && prev.by === by && prev.choice === choice) return; // the same ballot again
    if (prev) return refuse();
    if (!inRoom(x, mt.id, by)) return refuse();
    if (!voter(x, x.get("member", forM))) return refuse();
    if (forM !== by) {
      const pr = x.get("proxy", forM);
      if (!pr || pr.to !== by || arrived(x, mt.id, forM)) return refuse();
    }
    if (mo.about === forM) return refuse();
    if (!["yes", "no", "abstain"].includes(choice)) return refuse();
    v.ballots[forM] = { by, choice };
    x.put("vote", vk, v);
  },

  async "vote.closed"(x, p) {
    const mo = x.get("motion", p.motion);
    const mt = mo?.invitedFor != null ? x.get("meeting", mo.invitedFor) : null;
    if (!mt) return;
    const vk = `${mt.id} ${mo.id}`;
    const v = x.get("vote", vk);
    if (!v || v.state !== "open") return;
    const q = quorum(x, mt);
    v.state = "shut";
    if (!q.ok) {
      x.put("vote", vk, v);
      await x.call("hall.tell", { kind: "no-quorum", about: mo.id, data: {} }, `noquorum|${vk}|close|${v.attempts}`);
      return;
    }
    const t = { yes: 0, no: 0, abstain: 0 };
    for (const b of Object.values(v.ballots)) t[b.choice]++;
    const passed = mo.changesArticles ? t.yes >= 1 && 4 * t.yes >= 3 * (t.yes + t.no) : t.yes > t.no;
    mo.status = "decided";
    mo.decision = { meeting: mt.id, passed };
    x.put("motion", mo.id, mo);
    x.put("vote", vk, v);
    const data = { ...t, passed };
    await x.call("documents.make", { kind: "result", about: mo.id, data }, `result|${vk}|${v.attempts}`);
    await x.call("hall.tell", { kind: "result", about: mo.id, data }, `hall-result|${vk}|${v.attempts}`);
  },
};

async function applyEvent(event, env) {
  const x = txn(env);
  const h = H[event.type];
  if (h) await h(x, event.payload ?? {});
  x.commit();
  for (const e of x.emits) await env.emit(e.type, e.payload, e.id);
}

// ---------- the invitation, reminder, minutes and overdue actions ----------

async function invite(env, id) {
  const x = txn(env);
  const mt = x.get("meeting", id);
  if (!mt) throw new Error(`meeting ${id} is not recorded yet`);
  if (mt.invitedAt != null) return;
  for (const mo of x.all("motion", (r) => r.status === "open" && r.invitedFor == null)) {
    const n = new Set(mo.supporters.filter((s) => s !== mo.by && isMember(x.get("member", s)))).size;
    if (n >= 2) {
      mo.invitedFor = id;
      x.put("motion", mo.id, mo);
    } else {
      mo.status = "dropped";
      x.put("motion", mo.id, mo);
      const maker = x.get("member", mo.by);
      if (maker) await sendTo(x, maker, "motion-unsupported", mo.id, {}, mo.id);
    }
  }
  for (const mo of x.all("motion", (r) => r.status === "withdrawn" && r.invitedFor == null)) {
    mo.invitedFor = id;
    x.put("motion", mo.id, mo);
  }
  await agenda(x, mt, `${id}|invite`);
  for (const mem of x.all("member", isMember)) await sendTo(x, mem, "invitation", null, {}, id);
  mt.invitedAt = x.now;
  x.put("meeting", id, mt);
  x.commit();
}

async function remind(env, id) {
  const x = txn(env);
  if (!x.get("meeting", id)) return;
  for (const mem of x.all("member", (r) => voter(x, r))) {
    if (x.get("attendance", mem.id)) continue;
    if (x.get("proxy", mem.id)) continue;
    await sendTo(x, mem, "reminder", null, {}, id);
  }
  x.commit();
}

// withDocument: a correction, which remakes the minutes; else only a new ask
async function askAgain(env, id, withDocument) {
  const x = txn(env);
  const mt = x.get("meeting", id);
  if (!mt || mt.signed) return;
  mt.asks++;
  mt.lastAsk = x.now;
  if (withDocument) {
    mt.minutesRev++;
    const results = x
      .all("motion", (mo) => mo.decision?.meeting === id)
      .map((mo) => ({ motion: mo.id, passed: mo.decision.passed }));
    await x.call("documents.make", { kind: "minutes", about: null, data: { results } }, `minutes-doc|${id}|${mt.minutesRev}`);
  }
  await x.call("office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign|${id}|${mt.asks}`);
  x.put("meeting", id, mt);
  x.commit();
}

async function signed(env, id) {
  const x = txn(env);
  const mt = x.get("meeting", id);
  if (!mt || mt.signed) return;
  mt.signed = true;
  x.put("meeting", id, mt);
  for (const mem of x.all("member", isMember)) await sendTo(x, mem, "minutes", null, {}, id);
  for (const mo of x.all("motion", (r) => r.decision?.meeting === id && r.decision.passed)) {
    const resp = x.get("member", mo.responsible);
    if (!isMember(resp)) {
      await x.call("office.task", { kind: "find-responsible", member: null, about: mo.id, data: {} }, `find|${mo.id}`);
      continue;
    }
    await sendTo(x, resp, "your-task", mo.id, {}, mo.id);
    x.emits.push({ type: "task.started", payload: { motion: mo.id, at: x.now }, id: `started|${mo.id}` });
  }
  x.commit();
  for (const e of x.emits) await env.emit(e.type, e.payload, e.id);
}

async function overdue(env, motion) {
  const x = txn(env);
  const mo = x.get("motion", motion);
  if (!mo || mo.taskDone) return;
  const resp = x.get("member", mo.responsible);
  if (!isMember(resp)) return;
  await sendTo(x, resp, "task-overdue", mo.id, {}, mo.id);
  x.commit();
}

// ---------- the scripts ----------

export const scripts = {
  // one event, one step
  async apply(event, step, env) {
    await step.do("apply", () => applyEvent(event, env));
  },

  // the timeline of a meeting: the invitation, then the reminder
  async clock(event, step, env) {
    const { meeting, date } = event.payload;
    await step.sleepUntil("invite-time", date - d(21));
    await step.do("invite", () => invite(env, meeting));
    await step.sleepUntil("reminder-time", date - d(7));
    await step.do("remind", () => remind(env, meeting));
  },

  // the minutes of a closed meeting, until they are signed
  async minutes(event, step, env) {
    const id = event.payload.meeting;
    for (let k = 0; ; k++) {
      const mt = env.db.get("meeting", id);
      const got = await step.waitForEvent(`wait-${k}`, {
        type: ["minutes.signed", "minutes.corrected"],
        until: mt.lastAsk + d(14),
      });
      if (!got) {
        await step.do(`ask-${k}`, () => askAgain(env, id, false));
        continue;
      }
      if (got.type === "minutes.corrected") {
        await step.do(`fix-${k}`, () => askAgain(env, id, true));
        continue;
      }
      await step.do(`signed-${k}`, () => signed(env, id));
      return;
    }
  },

  // the task of a passed motion, 60 days after its your-task
  async overdue(event, step, env) {
    const { motion, at } = event.payload;
    await step.sleepUntil("wait", at + d(60));
    await step.do("check", () => overdue(env, motion));
  },
};

// ---------- which run hears which event ----------

const APPLY = new Set([
  "member.joined", "member.left", "fee.paid", "meeting.called", "meeting.opened", "meeting.closed",
  "member.arrived", "member.wentHome", "motion.sent", "motion.supported", "motion.changed",
  "motion.withdrawn", "motion.takenOver", "task.done", "mail.returned", "attendance.said",
  "proxy.given", "proxy.takenBack", "vote.opened", "ballot.cast", "vote.closed",
]);

export function route(event, { db }) {
  const p = event.payload ?? {};
  if (APPLY.has(event.type)) {
    const out = [{ script: "apply", id: event.id, start: true }];
    if (event.type === "meeting.called") out.push({ script: "clock", id: p.meeting, start: true });
    return out;
  }
  if (event.type === "minutes.signed" || event.type === "minutes.corrected") {
    // always the minutes of the last meeting that was closed
    const last = db.find("meeting", (m) => m.closed != null).sort((a, b) => b.closed - a.closed)[0];
    return last ? [{ script: "minutes", id: last.id }] : [];
  }
  if (event.type === "minutes.start") return [{ script: "minutes", id: p.meeting, start: true }];
  if (event.type === "task.started") return [{ script: "overdue", id: p.motion, start: true }];
  return [];
}
