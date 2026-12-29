// The general assembly of Tarn Hollow Community Energy.
//
// One fold over the facts says how everything stands and, in `out`, everything that
// has ever become due. The facts only grow, so what was due once stays due (only a
// member who has left drops out, at the very end). Deadlines are timers inside the
// fold: they fire before the first fact that is heard at or after their time, so it
// does not matter when the host gets round to looking.

const HOUR = 36e5;
const DAY = 864e5;

function fold(facts, now) {
  const s = {
    clock: 0,
    members: new Map(),
    motions: new Map(),
    early: new Map(), // what was heard about a motion before the motion itself
    supports: new Map(), // motion -> Set of members
    proxies: new Map(), // giver -> holder
    proxyCount: new Map(), // giver -> how many proxies were accepted
    earlyProxies: new Map(), // heard before we heard that the giver had joined
    meeting: null, // { date }
    invited: false,
    reminded: false,
    round: 1,
    open: false,
    over: false,
    present: new Set(),
    arrived: new Set(), // has been in the room today: their proxy sleeps
    votes: new Map(), // motion -> open vote
    voteNo: new Map(), // motion -> votes opened so far
    lastBallots: new Map(), // motion -> ballots of the last vote that was closed
    letters: new Map(), // motion -> Map member -> { choice }: the standing letters
    letterCount: new Map(), // `motion/member` -> how many letters were accepted
    earlyLetters: new Map(), // member -> letters heard before we heard that they had joined
    decided: [], // motions decided at the meeting that is on
    agendaNo: 0,
    minutes: [], // one for each closed meeting
    done: new Set(), // motions whose task is reported done
    out: [],
    ids: new Set(),
  };

  // ---- what is due ----
  const push = (item) => {
    if (s.ids.has(item.id)) return;
    s.ids.add(item.id);
    s.out.push(item);
  };
  const mail = (to, kind, reason, { about = null, data = {}, after, unless } = {}) => {
    if (s.members.get(to)?.left) return;
    push({ id: `msg:${kind}:${to}:${reason}`, msg: { to, kind, about, data }, after, unless });
  };
  const toAll = (kind, reason, opts) => {
    for (const m of s.members.values()) if (m.known && !m.left) mail(m.id, kind, reason, opts);
  };
  const task = (id, kind, member, about, extra = {}) =>
    push({ id, call: "office.task", input: { kind, member, about, data: {} }, ...extra });
  const document = (id, kind, about, data) => push({ id, call: "documents.make", input: { kind, about, data } });
  const hall = (id, kind, about, data = {}) => push({ id, call: "hall.tell", input: { kind, about, data } });

  // ---- how things stand ----
  const member = (id) => {
    if (!s.members.has(id)) s.members.set(id, { id, known: false, left: false, paid: false, late: false });
    return s.members.get(id);
  };
  const isMember = (id) => {
    const m = s.members.get(id);
    return !!m && m.known && !m.left;
  };
  const hasVote = (id) => {
    const m = s.members.get(id);
    return isMember(id) && m.paid && !m.late;
  };
  const roundStart = () => s.meeting.date + (s.round === 2 ? 14 * DAY : 0);
  const meetingDay = () => !!s.meeting && !s.over && s.clock >= roundStart() - DAY;
  const supportersOf = (id) => s.supports.get(id) ?? new Set();
  // a letter that counts now: it stands, the member has a vote, and has not been in the room today
  const goodLetter = (motion, id) =>
    !!s.letters.get(motion)?.has(id) && hasVote(id) && !s.arrived.has(id) && s.motions.get(motion)?.status === "open";
  const standing = () => [...s.motions.values()].filter((m) => m.onAgenda && m.status === "open").map((m) => m.id);
  const agendaDoc = () => `doc:agenda:${s.agendaNo}`;
  const makeAgenda = () => {
    s.agendaNo++;
    document(agendaDoc(), "agenda", null, { motions: standing() });
  };

  // ---- motions ----
  const withdraw = (m) => {
    m.status = "withdrawn";
    m.withdrawals++;
    s.votes.delete(m.id);
    if (s.invited) toAll("motion-withdrawn", `${m.id}:${m.withdrawals}`, { about: m.id });
    if (m.offer) takeOver(m, m.offer);
  };
  const takeOver = (m, by) => {
    if (s.open || s.over || m.status !== "withdrawn") return;
    if (!isMember(by) || by === m.by || !supportersOf(m.id).has(by) || m.takers.has(by)) return;
    m.offer = null;
    m.takers.add(by);
    m.by = by;
    m.status = "open";
    if (s.invited) toAll("motion-stands", `${m.id}:${m.withdrawals}`, { about: m.id });
  };
  // the text changed: the letters on it are void, and their writers are told
  const voidLetters = (m) => {
    for (const id of s.letters.get(m.id)?.keys() ?? []) mail(id, "letter-void", `${m.id}:${m.changes.size}`, { about: m.id });
    s.letters.delete(m.id);
  };
  const tooLate = (m, at) => {
    if (s.meeting && at > s.meeting.date - 28 * DAY) {
      m.status = "late";
      mail(m.by, "motion-late", m.id, { about: m.id });
    }
  };
  const aboutMotion = (type, p, at) => {
    const m = s.motions.get(p.motion);
    if (!m) {
      if (!s.early.has(p.motion)) s.early.set(p.motion, []);
      s.early.get(p.motion).push({ type, p, at });
      return;
    }
    if (type === "motion.changed") {
      const said = `${p.by}\n${p.text}`;
      if (p.by !== m.by || m.changes.has(said) || p.text === m.text) return;
      if (["late", "unsupported", "withdrawn", "dead"].includes(m.status)) return;
      m.changes.add(said);
      if (!s.invited) m.text = p.text;
      else if (m.status === "open" && s.round === 1 && !s.open && !s.over && at <= s.meeting.date - 15 * DAY) {
        m.text = p.text;
        makeAgenda();
        toAll("agenda-changed", `${m.id}:${m.changes.size}`, { about: m.id, after: agendaDoc() });
        voidLetters(m);
      } else mail(m.by, "change-too-late", `${m.id}:${m.changes.size}`, { about: m.id });
    } else if (type === "motion.withdrawn") {
      if (p.by === m.by && m.status === "open" && !s.open && !s.over) withdraw(m);
    } else if (type === "motion.takenOver") {
      if (m.status === "withdrawn") takeOver(m, p.by);
      // heard before the withdrawal: it waits for it
      else if (m.status === "open" && p.by !== m.by && supportersOf(m.id).has(p.by) && !m.takers.has(p.by) && !s.open) m.offer = p.by;
    }
  };

  // ---- the meeting ----
  const count = (motion) => {
    const there = new Set([...s.present].filter(hasVote));
    for (const [from, to] of s.proxies)
      if (s.present.has(to) && !s.arrived.has(from) && hasVote(from)) there.add(from);
    for (const id of s.letters.get(motion)?.keys() ?? []) if (goodLetter(motion, id)) there.add(id);
    return there.size;
  };
  const quorum = (motion) => {
    if (s.round === 2) return true;
    const all = [...s.members.keys()].filter(hasVote).length;
    const there = count(motion);
    return there > 0 && there * 3 >= all;
  };

  const ballot = ({ motion, by, for: whom, choice }) => {
    const vote = s.votes.get(motion);
    const same = (b) => b && b.by === by && b.choice === choice;
    const number = s.voteNo.get(motion) ?? 0;
    const refuse = (why) =>
      hall(`hall:refused:${motion}:${number}:${by}:${whom}:${choice}:${why}`, "ballot-refused", motion, { by, for: whom });
    if (!vote) {
      if (!same(s.lastBallots.get(motion)?.get(whom))) refuse("closed");
      return;
    }
    if (same(vote.ballots.get(whom))) return; // the same report again
    if (!s.present.has(by)) return refuse("away");
    if (by !== whom && !(s.proxies.get(whom) === by && !s.arrived.has(whom))) return refuse("proxy");
    if (!hasVote(whom)) return refuse("novote");
    if (vote.ballots.has(whom)) return refuse("twice");
    if (s.motions.get(motion).about === whom) return refuse("about");
    if (!["yes", "no", "abstain"].includes(choice)) return;
    vote.ballots.set(whom, { by, choice });
  };

  const closeVote = (motion, n) => {
    const vote = s.votes.get(motion);
    if (!vote) return;
    s.votes.delete(motion);
    s.lastBallots.set(motion, vote.ballots);
    if (!quorum(motion)) return hall(`hall:no-quorum:${motion}:${n}`, "no-quorum", motion);
    const m = s.motions.get(motion);
    // the votes cast in the room, and the good letters of those who cast none
    const ballots = new Map(vote.ballots);
    for (const [id, l] of s.letters.get(motion) ?? [])
      if (!ballots.has(id) && goodLetter(motion, id)) ballots.set(id, { by: id, choice: l.choice });
    const data = { yes: 0, no: 0, abstain: 0, passed: false };
    for (const [whom, b] of ballots) if (!s.members.get(whom).left) data[b.choice]++;
    const cast = data.yes + data.no;
    data.passed = m.changesArticles ? cast > 0 && data.yes * 4 >= cast * 3 : data.yes > data.no;
    m.status = data.passed ? "passed" : "failed";
    s.decided.push(motion);
    document(`doc:result:${motion}`, "result", motion, data);
    hall(`hall:result:${motion}`, "result", motion, data);
    if (data.passed && s.members.get(m.responsible)?.left) findResponsible(m);
  };

  const findResponsible = (m) => {
    if (!s.done.has(m.id)) task(`task:find:${m.id}`, "find-responsible", null, m.id);
  };

  const askToSign = (mi) => {
    mi.asked = s.clock;
    mi.asks++;
    task(`task:sign:${mi.round}:${mi.asks}`, "sign-minutes", null, null, {
      after: mi.doc,
      unless: () => mi.signed !== null,
    });
  };
  const makeMinutes = (mi, correction) => {
    mi.version++;
    mi.doc = `doc:minutes:${mi.round}:${mi.version}`;
    const results = mi.motions.map((id) => ({ motion: id, passed: s.motions.get(id).status === "passed" }));
    document(mi.doc, "minutes", null, correction === undefined ? { results } : { results, correction });
    askToSign(mi);
  };

  const closeMeeting = () => {
    s.open = false;
    s.present.clear();
    s.arrived.clear();
    s.votes.clear();
    const mi = { round: s.round, motions: s.decided, version: 0, asks: 0, signed: null, corrections: new Set() };
    s.minutes.push(mi);
    s.decided = [];
    makeMinutes(mi);
    const all = [...s.motions.values()].filter((m) => m.onAgenda);
    const left = all.filter((m) => m.status === "open");
    for (const m of all) if (m.status === "withdrawn") m.status = "dead";
    if (s.round === 1 && left.length) {
      s.round = 2;
      toAll("second-invitation", "second", { data: { motions: left.map((m) => m.id) } });
      for (const [from, to] of s.proxies) if (s.members.get(to).left) voidProxy(from, to);
    } else {
      s.over = true;
      for (const m of left) m.status = "dead";
    }
  };

  // ---- proxies ----
  const voidProxy = (from, to) => {
    s.proxies.delete(from);
    mail(from, "proxy-void", `${to}:${s.proxyCount.get(from)}`);
  };
  const giveProxy = ({ from, to }, at) => {
    if (!s.members.get(from)?.known) return void s.earlyProxies.set(from, { p: { from, to }, at });
    if (!isMember(from) || s.proxies.get(from) === to) return;
    const held = [...s.proxies].filter(([f, t]) => t === to && f !== from).length;
    const why =
      s.over || (s.meeting && at > roundStart() - 48 * HOUR)
        ? "late"
        : from === to || !isMember(to) || s.members.get(from).late
          ? "who"
          : held >= 2
            ? "full"
            : null;
    const number = s.proxyCount.get(from) ?? 0;
    if (why) return mail(from, "proxy-refused", `${to}:${s.round}:${number}:${why}`);
    s.proxies.set(from, to);
    s.proxyCount.set(from, number + 1);
    for (const ls of s.letters.values()) ls.delete(from); // a proxy voids all their letters, silently
    mail(from, "proxy-accepted", `${to}:${number + 1}`);
  };

  // ---- letters ----
  const letter = (p, at) => {
    const { member: from, motion, choice } = p;
    if (!s.members.get(from)?.known) {
      if (!s.earlyLetters.has(from)) s.earlyLetters.set(from, []);
      return void s.earlyLetters.get(from).push({ p, at });
    }
    if (!isMember(from) || !["yes", "no", "abstain"].includes(choice)) return;
    if (s.letters.get(motion)?.get(from)?.choice === choice) return; // the same letter again
    const number = s.letterCount.get(`${motion}/${from}`) ?? 0;
    const m = s.motions.get(motion);
    const why =
      s.over || (s.meeting && at > roundStart() - 48 * HOUR)
        ? "late"
        : !m || !m.onAgenda || m.status !== "open"
          ? "agenda"
          : s.members.get(from).late
            ? "joined"
            : m.about === from
              ? "about"
              : s.proxies.has(from)
                ? "proxy"
                : null;
    if (why) return mail(from, "letter-refused", `${motion}:${why}:${number}:${choice}`, { about: motion });
    if (!s.letters.has(motion)) s.letters.set(motion, new Map());
    s.letters.get(motion).set(from, { choice }); // a new letter takes the place of the older one
    s.letterCount.set(`${motion}/${from}`, number + 1);
    mail(from, "letter-accepted", `${motion}:${number + 1}`, { about: motion });
  };

  // ---- members ----
  const leave = (id) => {
    const m = member(id);
    if (m.left) return;
    m.left = true;
    s.present.delete(id);
    s.proxies.delete(id);
    if (!s.open && !s.over) for (const [from, to] of s.proxies) if (to === id) voidProxy(from, to);
    for (const motion of s.motions.values()) {
      if (motion.by === id && motion.status === "open" && !s.over) withdraw(motion);
      if (motion.responsible === id && motion.status === "passed") findResponsible(motion);
    }
  };

  // ---- timers ----
  const timers = () => {
    const list = [];
    if (s.meeting && !s.open && !s.over && s.round === 1) {
      if (!s.invited)
        list.push({
          at: s.meeting.date - 21 * DAY,
          fire() {
            for (const m of s.motions.values()) {
              if (m.status !== "open" && m.status !== "withdrawn") continue;
              const support = [...supportersOf(m.id)].filter((x) => x !== m.author && !s.members.get(x)?.left);
              if (support.length >= 2) m.onAgenda = true;
              else {
                if (m.status === "open") mail(m.by, "motion-unsupported", m.id, { about: m.id });
                m.status = "unsupported";
              }
            }
            s.invited = true;
            makeAgenda();
            toAll("invitation", "first", { after: agendaDoc() });
          },
        });
      else if (!s.reminded)
        list.push({
          at: s.meeting.date - 7 * DAY,
          fire() {
            s.reminded = true;
            for (const id of s.members.keys())
              if (hasVote(id) && s.members.get(id).coming === undefined && !s.proxies.has(id))
                mail(id, "reminder", "first", { unless: () => s.minutes.length > 0 });
          },
        });
    }
    const last = s.minutes.at(-1);
    if (last && last.signed === null) list.push({ at: last.asked + 14 * DAY, fire: () => askToSign(last) });
    for (const mi of s.minutes) {
      if (mi.signed === null || mi.chased) continue;
      list.push({
        at: mi.signed + 60 * DAY,
        fire() {
          mi.chased = true;
          for (const id of mi.motions) {
            const m = s.motions.get(id);
            if (m.status === "passed" && !s.done.has(id))
              mail(m.responsible, "task-overdue", id, { about: id, unless: () => s.done.has(id) });
          }
        },
      });
    }
    return list.sort((a, b) => a.at - b.at);
  };
  const advance = (t) => {
    for (let next = timers()[0]; next && next.at <= t; next = timers()[0]) {
      s.clock = Math.max(s.clock, next.at);
      next.fire();
    }
    s.clock = Math.max(s.clock, t);
  };

  // ---- events ----
  const on = {
    "member.joined"(p) {
      const m = member(p.member);
      if (m.known || m.left) return;
      Object.assign(m, { known: true, email: p.email, late: s.invited });
      if (s.invited && !s.minutes.length) mail(m.id, "invitation", "first", { after: agendaDoc() });
      const proxy = s.earlyProxies.get(m.id);
      if (proxy) giveProxy(proxy.p, proxy.at);
      for (const l of s.earlyLetters.get(m.id) ?? []) letter(l.p, l.at);
      s.earlyLetters.delete(m.id);
    },
    "member.left": (p) => leave(p.member),
    "fee.paid": (p) => void (member(p.member).paid = true),
    "meeting.called"(p, at) {
      if (s.meeting) return;
      s.meeting = { date: p.date };
      for (const m of s.motions.values()) if (m.status === "open" || m.status === "withdrawn") tooLate(m, m.sent);
    },
    "motion.sent"(p, at) {
      if (s.motions.has(p.motion)) return;
      const m = {
        id: p.motion,
        by: p.by,
        author: p.by,
        text: p.text,
        changesArticles: !!p.changesArticles,
        about: p.about,
        responsible: p.responsible,
        status: "open",
        sent: at,
        onAgenda: false,
        withdrawals: 0,
        offer: null,
        takers: new Set(),
        changes: new Set(),
      };
      s.motions.set(m.id, m);
      tooLate(m, at);
      // after the invitation, without the support it needed by then
      if (m.status === "open" && s.invited) {
        m.status = "late";
        mail(m.by, "motion-late", m.id, { about: m.id });
      }
      if (m.status !== "open") return;
      if (s.members.get(m.by)?.left) withdraw(m);
      for (const e of s.early.get(m.id) ?? []) aboutMotion(e.type, e.p, e.at);
      s.early.delete(m.id);
    },
    "motion.supported"(p) {
      if (!s.supports.has(p.motion)) s.supports.set(p.motion, new Set());
      s.supports.get(p.motion).add(p.by);
    },
    "motion.changed": (p, at) => aboutMotion("motion.changed", p, at),
    "motion.withdrawn": (p, at) => aboutMotion("motion.withdrawn", p, at),
    "motion.takenOver": (p, at) => aboutMotion("motion.takenOver", p, at),
    "mail.returned"(p) {
      // held back (by `member`) until we know the member
      if (!s.members.get(p.member)?.left) task(`task:telephone:${p.member}`, "telephone", p.member, null);
    },
    "attendance.said": (p) => void (member(p.member).coming = !!p.coming),
    "proxy.given": giveProxy,
    "proxy.takenBack"(p) {
      s.earlyProxies.delete(p.from);
      if (!s.open && !s.over) s.proxies.delete(p.from);
    },
    "meeting.opened"() {
      if (s.open || !meetingDay()) return;
      s.open = true;
      for (const m of s.motions.values()) if (m.onAgenda && m.status === "withdrawn") m.status = "dead";
    },
    "member.arrived"(p) {
      if (!meetingDay() || s.members.get(p.member)?.left) return;
      s.present.add(p.member);
      s.arrived.add(p.member);
    },
    "member.wentHome"(p) {
      s.present.delete(p.member);
      if (meetingDay()) s.arrived.add(p.member);
    },
    "vote.opened"(p, at, n) {
      const m = s.motions.get(p.motion);
      if (!s.open || !m?.onAgenda || m.status !== "open" || s.votes.has(m.id)) return;
      if (!quorum(m.id)) return hall(`hall:no-quorum:${m.id}:${n}`, "no-quorum", m.id);
      s.voteNo.set(m.id, (s.voteNo.get(m.id) ?? 0) + 1);
      s.votes.set(m.id, { ballots: new Map() });
    },
    "ballot.cast": ballot,
    "letter.vote": (p, at) => letter(p, at),
    "vote.closed": (p, at, n) => closeVote(p.motion, n),
    "meeting.closed"() {
      if (s.open) closeMeeting();
    },
    "minutes.corrected"(p) {
      const mi = s.minutes.at(-1);
      if (!mi || mi.signed !== null || mi.corrections.has(p.text)) return;
      mi.corrections.add(p.text);
      makeMinutes(mi, p.text);
    },
    "minutes.signed"() {
      const mi = s.minutes.at(-1);
      if (!mi || mi.signed !== null) return;
      mi.signed = s.clock;
      toAll("minutes", `${mi.round}`, { after: mi.doc });
      for (const id of mi.motions) {
        const m = s.motions.get(id);
        if (m.status === "passed" && !s.done.has(id))
          mail(m.responsible, "your-task", id, { about: id, unless: () => s.done.has(id) });
      }
    },
    "task.done": (p) => void s.done.add(p.motion),
  };

  for (const f of facts) {
    if (!Object.hasOwn(on, f.type)) continue; // our own acts
    advance(f.at);
    on[f.type](f.payload, f.at, f.n);
  }
  advance(now);
  s.next = timers()[0]?.at;
  return s;
}

// The call for one thing that is due, or null if it cannot or must not be done (now).
function ready(item, s, done) {
  if (done.has(item.id) || item.unless?.()) return null;
  if (item.after && !done.has(item.after)) return null;
  if (item.msg) {
    const { to, kind, about, data } = item.msg;
    const m = s.members.get(to);
    if (!m?.known || m.left) return null;
    if (m.email) return { id: item.id, call: "mail.send", input: { to, kind, about, data } };
    return { id: item.id, call: "office.task", input: { kind: "letter", member: to, about, data: { ...data, kind } } };
  }
  const who = item.input.kind === "telephone" ? s.members.get(item.input.member) : null;
  if (item.input.kind === "telephone" && (!who?.known || who.left)) return null;
  return { id: item.id, call: item.call, input: item.input };
}

export const rules = [
  function assembly(facts, now) {
    const s = fold(facts, now);
    const done = new Set(facts.filter((f) => f.type.startsWith("did:")).map((f) => f.payload.id));
    const due = s.out.map((item) => ready(item, s, done)).filter(Boolean);
    // wake the host for the next deadline
    if (s.next !== undefined) due.push({ id: `clock:${s.next}`, at: s.next, state: { type: "clock", payload: {} } });
    return due;
  },
];
