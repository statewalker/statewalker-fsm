// The author's own solution, for the key. No maker sees it.
const DAY = 864e5;
const H = 36e5;
export const CHANGED = { letters: true };
export const reference = (rules = {}) => {
  const on = {};
  const M = (x, id) => x.db.get("member", id);
  const T = (x, id) => x.db.get("motion", id);
  const put = (x, t, r) => x.db.put(t, r.id, r);
  const members = (x) => x.db.find("member", (m) => !m.left);
  const G = (x) => x.db.get("meeting", "g") ?? { id: "g", phase: "none" };
  async function say(x, key, to, kind, about = null, data = {}) {
    const m = M(x, to);
    if (!m || m.left) return;
    if (m.email) await x.call("mail.send", { to, kind, about, data }, `${kind}:${to}:${key}`);
    else
      await x.call(
        "office.task",
        { kind: "letter", member: to, about, data: { kind } },
        `${kind}:${to}:${key}`,
      );
  }
  async function all(x, key, kind, about, data) {
    for (const m of members(x)) await say(x, key, m.id, kind, about, data);
  }
  const votes = (m) => m && !m.left && m.paid && !m.afterwards;
  const live = (t) => t.state === "on";
  on["member.joined"] = async ({ id, payload: { member, email } }, x) => {
    const g = G(x);
    if (!M(x, member)) x.db.put("member", member, { email, afterwards: !!g.invited });
    if (g.invited) await say(x, "late", member, "invitation");
    void id;
  };
  on["fee.paid"] = async ({ payload: { member } }, x) => {
    if (M(x, member)) put(x, "member", { ...M(x, member), paid: true });
  };
  on["member.left"] = async ({ id, payload: { member } }, x) => {
    const g = G(x);
    put(x, "member", { ...M(x, member), left: true });
    for (const t of x.db.find(
      "motion",
      (y) => y.by === member && (live(y) || y.leaving === id || y.state === "sent"),
    ))
      await withdraw(x, t, id);
    x.db.delete("proxy", member);
    if (g.phase !== "open" && g.phase !== "over")
      for (const p of x.db.find("proxy", (y) => y.to === member)) {
        await say(x, `${p.n}`, p.id, "proxy-void");
        x.db.delete("proxy", p.id);
      }
    for (const t of x.db.find(
      "motion",
      (y) => y.responsible === member && y.state === "passed" && !y.done,
    ))
      await x.call(
        "office.task",
        { kind: "find-responsible", member: null, about: t.id, data: {} },
        `find:${t.id}`,
      );
  };
  on["meeting.called"] = async ({ payload: { date } }, x) => {
    put(x, "meeting", { id: "g", phase: "called", date });
    x.later("invite", date - 21 * DAY, "invite", {});
    x.later("remind", date - 7 * DAY, "remind", {});
  };
  on["motion.sent"] = async ({ payload: p }, x) => {
    const g = G(x);
    if (x.now() > g.date - 28 * DAY) return say(x, p.motion, p.by, "motion-late", p.motion);
    x.db.put("motion", p.motion, { ...p, supporters: [], state: "sent" });
  };
  on["motion.supported"] = async ({ payload: { motion, by } }, x) => {
    const t = T(x, motion);
    if (t?.state !== "sent" || by === t.by || t.supporters.includes(by)) return;
    put(x, "motion", { ...t, supporters: [...t.supporters, by] });
  };
  on["motion.changed"] = async ({ id, payload: { motion, by, text } }, x) => {
    const t = T(x, motion);
    const g = G(x);
    if (!t || t.by !== by) return;
    if (t.state === "sent") return put(x, "motion", { ...t, text });
    if (t.state !== "on") return;
    if (x.now() > g.date - 15 * DAY) return say(x, id, by, "change-too-late", motion);
    await x.call(
      "documents.make",
      {
        kind: "agenda",
        about: motion,
        data: { motions: x.db.find("motion", live).map((y) => y.id) },
      },
      `agenda:${id}`,
    );
    await all(x, id, "agenda-changed", motion);
    if (rules.letters) await voidLetters(x, motion, id);
    put(x, "motion", { ...t, text });
  };
  async function withdraw(x, t, id) {
    const g = G(x);
    if (t.state === "sent") return put(x, "motion", { ...t, state: "gone" });
    if (g.phase === "open" || g.phase === "over") return;
    put(x, "motion", { ...t, state: "withdrawn", leaving: id });
    await all(x, id + t.id, "motion-withdrawn", t.id);
    put(x, "motion", { ...t, state: "withdrawn" });
  }
  on["motion.withdrawn"] = async ({ id, payload: { motion, by } }, x) => {
    const t = T(x, motion);
    if (!t || t.by !== by || !(["sent", "on"].includes(t.state) || t.leaving === id)) return;
    await withdraw(x, t, id);
  };
  on["motion.takenOver"] = async ({ id, payload: { motion, by } }, x) => {
    const t = T(x, motion);
    const g = G(x);
    if (
      !t ||
      !(t.state === "withdrawn" || t.taking === id) ||
      !t.supporters.includes(by) ||
      M(x, by).left ||
      ["open", "over"].includes(g.phase)
    )
      return;
    put(x, "motion", { ...t, state: "on", by, taking: id });
    await all(x, id, "motion-stands", motion);
    put(x, "motion", { ...t, state: "on", by });
  };
  on.invite = async (_, x) => {
    const g = G(x);
    for (const t of x.db.find("motion", (y) => y.state === "sent")) {
      if (t.supporters.filter((s) => !M(x, s).left).length >= 2)
        put(x, "motion", { ...t, state: "on" });
      else {
        await say(x, t.id, t.by, "motion-unsupported", t.id);
        put(x, "motion", { ...t, state: "out" });
      }
    }
    await x.call(
      "documents.make",
      {
        kind: "agenda",
        about: null,
        data: { motions: x.db.find("motion", live).map((y) => y.id) },
      },
      "agenda",
    );
    await all(x, "first", "invitation");
    put(x, "meeting", { ...g, invited: true });
  };
  on["mail.returned"] = async ({ payload: { member } }, x) => {
    if (!M(x, member).left)
      await x.call(
        "office.task",
        { kind: "telephone", member, about: null, data: {} },
        `phone:${member}`,
      );
  };
  on["attendance.said"] = async ({ payload: { member } }, x) =>
    put(x, "member", { ...M(x, member), said: true });
  on.remind = async (_, x) => {
    const g = G(x);
    const to =
      g.reminding ??
      members(x)
        .filter((m) => votes(m) && !m.said && !x.db.get("proxy", m.id))
        .map((m) => m.id);
    put(x, "meeting", { ...g, reminding: to });
    for (const m of to) await say(x, "", m, "reminder");
  };
  on["proxy.given"] = async ({ id, payload: { from, to } }, x) => {
    const g = G(x);
    const others = x.db.find("proxy", (p) => p.to === to && p.id !== from).length;
    const late = ["open", "over"].includes(g.phase) || x.now() > g.date - 48 * H;
    if (late || others >= 2 || M(x, to).left) return say(x, id, from, "proxy-refused");
    x.db.put("proxy", from, { to, n: id });
    if (rules.letters)
      for (const l of x.db.find("letter", (y) => y.member === from)) x.db.delete("letter", l.id);
    await say(x, id, from, "proxy-accepted");
  };
  on["proxy.takenBack"] = async ({ payload: { from } }, x) => {
    if (!["open", "over"].includes(G(x).phase)) x.db.delete("proxy", from);
  };
  const phase = (g) => g.phase;
  on["meeting.opened"] = async (_, x) => {
    const g = G(x);
    if (phase(g) === "open") return;
    for (const t of x.db.find("motion", (y) => y.state === "withdrawn"))
      put(x, "motion", { ...t, state: "dead" });
    put(x, "meeting", { ...g, phase: "open" });
  };
  on["member.arrived"] = async ({ payload: { member } }, x) => {
    put(x, "member", { ...M(x, member), room: true, arrived: true });
    if (rules.letters)
      for (const l of x.db.find("letter", (y) => y.member === member))
        x.db.put("letter", l.id, { ...l, sleeps: true });
  };
  on["member.wentHome"] = async ({ payload: { member } }, x) =>
    put(x, "member", { ...M(x, member), room: false });
  const holder = (x, m) => {
    const p = x.db.get("proxy", m.id);
    return p && !m.arrived && M(x, p.to)?.room ? p.to : undefined;
  };
  const letter = (x, m, motion) => {
    const l = rules.letters && x.db.get("letter", `${m}/${motion}`);
    return l && !l.sleeps ? l : undefined;
  };
  const quorum = (x, motion) => {
    if (G(x).second) return true;
    const with_ = members(x).filter(votes);
    const there = with_.filter((m) => m.room || holder(x, m) || letter(x, m.id, motion));
    return there.length * 3 >= with_.length;
  };
  on["vote.opened"] = async ({ id, payload: { motion } }, x) => {
    const t = T(x, motion);
    if (G(x).phase !== "open" || t?.state !== "on" || t.open) return;
    if (!quorum(x, motion))
      return x.call("hall.tell", { kind: "no-quorum", about: motion, data: {} }, `noq:${id}`);
    put(x, "motion", { ...t, open: true, cast: {} });
  };
  on["ballot.cast"] = async ({ id, payload: { motion, by, for: whose, choice } }, x) => {
    const t = T(x, motion);
    const m = M(x, whose);
    const may =
      t?.open &&
      !M(x, by)?.left &&
      M(x, by)?.room &&
      votes(m) &&
      t.about !== whose &&
      !(whose in t.cast) &&
      (by === whose || holder(x, m) === by) &&
      !letter(x, whose, motion);
    if (!may)
      return x.call(
        "hall.tell",
        { kind: "ballot-refused", about: motion, data: { by, for: whose } },
        `no:${id}`,
      );
    put(x, "motion", { ...t, cast: { ...t.cast, [whose]: choice } });
  };
  on["vote.closed"] = async ({ id, payload: { motion } }, x) => {
    const t = T(x, motion);
    if (!t?.open) return;
    const { open: _, cast, ...rest } = t;
    if (!quorum(x, motion)) {
      await x.call("hall.tell", { kind: "no-quorum", about: motion, data: {} }, `noq:${id}`);
      return put(x, "motion", rest);
    }
    const all_ = { ...cast };
    if (rules.letters)
      for (const m of members(x)) {
        const l = letter(x, m.id, motion);
        if (l && votes(m) && t.about !== m.id) all_[m.id] = l.choice;
      }
    const n = (c) => Object.values(all_).filter((y) => y === c).length;
    const [yes, no, abstain] = [n("yes"), n("no"), n("abstain")];
    const passed = t.changesArticles ? yes > 0 && yes * 4 >= (yes + no) * 3 : yes > no;
    const data = { yes, no, abstain, passed };
    await x.call("documents.make", { kind: "result", about: motion, data }, `result:${motion}`);
    await x.call("hall.tell", { kind: "result", about: motion, data }, `result:${motion}`);
    put(x, "motion", { ...rest, state: passed ? "passed" : "failed", at: G(x).second ? 2 : 1 });
    if (passed && M(x, t.responsible)?.left)
      await x.call(
        "office.task",
        { kind: "find-responsible", member: null, about: motion, data: {} },
        `find:${motion}`,
      );
  };
  async function minutes(x, id) {
    const g = G(x);
    const results = x.db
      .find("motion", (t) => t.at === (g.second ? 2 : 1))
      .map((t) => ({ motion: t.id, passed: t.state === "passed" }));
    await x.call(
      "documents.make",
      { kind: "minutes", about: null, data: { results } },
      `minutes:${id}`,
    );
    await ask(x, id);
  }
  async function ask(x, id) {
    await x.call(
      "office.task",
      { kind: "sign-minutes", member: null, about: null, data: {} },
      `sign:${id}`,
    );
    x.later("nag", x.now() + 14 * DAY, "nag", {});
  }
  on.nag = async ({ id }, x) => {
    await x.call(
      "office.task",
      { kind: "sign-minutes", member: null, about: null, data: {} },
      `sign:${id}`,
    );
    x.later("nag", x.now() + 14 * DAY, "nag", {});
  };
  on["meeting.closed"] = async ({ id }, x) => {
    const g = G(x);
    if (g.phase !== "open" && g.closing !== id) return;
    const left = g.left ?? x.db.find("motion", live).map((t) => t.id);
    put(x, "meeting", { ...g, closing: id, left });
    for (const t of x.db.find("motion", live)) {
      const { open: _, cast: _c, ...rest } = t;
      put(x, "motion", { ...rest, state: g.second ? "dead" : "on" });
    }
    await minutes(x, id);
    const more = !g.second && left.length > 0;
    if (more) await all(x, "second", "second-invitation", null, { motions: left });
    for (const m of members(x)) put(x, "member", { ...m, room: false, arrived: false });
    if (rules.letters)
      for (const l of x.db.find("letter")) x.db.put("letter", l.id, { ...l, sleeps: false });
    put(x, "meeting", {
      ...g,
      minutes: "asked",
      ...(more
        ? { phase: "between", second: true, date: g.date + 14 * DAY, signedFirst: false }
        : { phase: "over" }),
    });
  };
  on["minutes.corrected"] = async ({ id }, x) => {
    const g = G(x);
    if (g.minutes !== "asked") return;
    // between the meetings the last one closed is the first
    const first = g.phase === "between";
    const results = x.db
      .find("motion", (t) => t.at === (g.second && !first ? 2 : 1))
      .map((t) => ({ motion: t.id, passed: t.state === "passed" }));
    await x.call(
      "documents.make",
      { kind: "minutes", about: null, data: { results } },
      `minutes:${id}`,
    );
    await ask(x, id);
  };
  on["minutes.signed"] = async ({ id }, x) => {
    const g = G(x);
    if (g.minutes !== "asked" && g.signing !== id) return;
    put(x, "meeting", { ...g, signing: id });
    x.cancelLater("nag");
    await all(x, id, "minutes", null);
    const now = g.second && g.phase !== "between" ? 2 : 1;
    for (const t of x.db.find(
      "motion",
      (y) => y.at === now && y.state === "passed" && !y.done && !M(x, y.responsible).left,
    )) {
      await say(x, t.id, t.responsible, "your-task", t.id);
      x.later(`overdue:${t.id}`, x.now() + 60 * DAY, "overdue", { motion: t.id });
    }
    put(x, "meeting", { ...G(x), minutes: "signed" });
  };
  on.overdue = async ({ payload: { motion } }, x) => {
    const t = T(x, motion);
    if (!t.done) await say(x, motion, t.responsible, "task-overdue", motion);
  };
  on["task.done"] = async ({ payload: { motion } }, x) =>
    put(x, "motion", { ...T(x, motion), done: true });
  // the change: votes by letter
  async function voidLetters(x, motion, id) {
    for (const l of x.db.find("letter", (y) => y.motion === motion)) {
      await say(x, id, l.member, "letter-void", motion);
      x.db.delete("letter", l.id);
    }
  }
  on["letter.vote"] = async ({ id, payload: { member, motion, choice } }, x) => {
    const g = G(x);
    const t = T(x, motion);
    const m = M(x, member);
    const no =
      ["open", "over"].includes(g.phase) ||
      x.now() > g.date - 48 * H ||
      !t ||
      !(rules.onlyOnAgenda ? ["on"] : ["on", "withdrawn"]).includes(t.state) ||
      x.db.get("proxy", member) ||
      t.about === member ||
      m.afterwards;
    if (no) return say(x, id, member, "letter-refused", motion);
    x.db.put("letter", `${member}/${motion}`, { member, motion, choice });
    await say(x, id, member, "letter-accepted", motion);
  };
  return { on };
};
