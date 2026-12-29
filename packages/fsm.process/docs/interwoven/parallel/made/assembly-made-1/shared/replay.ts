// The rules of the assembly, in one place. `replay` goes through everything that was heard, in the order it was heard,
// together with the moments that come by the clock alone, and says which outside acts are due and whose they are.
// It is pure: the same log gives the same acts, so every process that asks gets the same answer, also after a stop.
// Each act has a key that names it; a process does each of its acts once.

// biome-ignore lint/suspicious/noExplicitAny: facts are plain JSON
type Any = any;

const HOUR = 36e5;
const DAY = 24 * HOUR;

export function replay(log: Record<string, Any>, now: number) {
  const s: Any = {
    members: new Map(), // id -> { joined, email, left, fee, late }
    motions: new Map(),
    proxies: new Map(), // giver -> { to, no }
    said: new Map(), // member -> coming
    waitingProxy: new Map(), // giver not heard of yet -> their proxy
    voided: new Set(), // givers to be told of a void proxy when the open meeting closes, if there is a second
    call: undefined, // { date, at }
    invited: undefined, // when the invitation went out
    agenda: 0, // version of the agenda document
    reminded: false,
    meeting: 1, // the one that is ahead or open
    open: false,
    over: false, // no further meeting
    room: new Set(),
    came: new Set(), // arrived at this meeting: their proxy sleeps
    moves: 0,
    votes: new Map(), // motion -> open vote
    lastVote: new Map(), // motion -> the ballots of its last closed vote
    tries: 0,
    minutes: [],
    tasks: new Map(), // passed motion -> task
    done: new Set(),
  };
  const acts: Any[] = [];
  const keys = new Set<string>();
  const act = (owner: string, key: string, rest: Any) => {
    if (keys.has(key)) return;
    keys.add(key);
    acts.push({ owner, key, ...rest });
  };

  const member = (id: string) => {
    if (!s.members.has(id)) s.members.set(id, {});
    return s.members.get(id);
  };
  const motion = (id: string) => {
    if (!s.motions.has(id)) s.motions.set(id, { id, supporters: new Set(), texts: new Set(), waiting: [], version: 0 });
    return s.motions.get(id);
  };
  const isMember = (id: string) => !!(s.members.get(id)?.joined && !s.members.get(id).left);
  const hasLeft = (id: string) => !!s.members.get(id)?.left;
  const hasVote = (id: string) => isMember(id) && !!s.members.get(id).fee && !s.members.get(id).late;
  const everybody = () => [...s.members.keys()].filter(isMember);

  const mail = (to: string, kind: string, about: string | null, data: Any, key: string, needs?: string) => {
    if (!hasLeft(to)) act(`member:${to}`, key, { mail: { kind, about, data }, needs });
  };
  const toAll = (kind: string, about: string | null, data: Any, key: string, needs?: string) => {
    for (const m of everybody()) mail(m, kind, about, data, `${key}:${m}`, needs);
  };
  const tell = (about: string, key: string, kind: string, data: Any) =>
    act(`motion:${about}`, key, { op: "hall.tell", input: { kind, about, data } });
  const agendaKey = () => `agenda:${s.agenda}`;
  const standing = () => [...s.motions.values()].filter((m: Any) => m.status === "live" && m.onAgenda).map((m: Any) => m.id);
  const makeAgenda = () => {
    s.agenda++;
    act("assembly", agendaKey(), { op: "documents.make", input: { kind: "agenda", about: null, data: { motions: standing() } } });
  };
  const due = (meeting: number) => (s.call ? s.call.date + (meeting === 2 ? 14 * DAY : 0) : undefined);

  const invitation = (to: string) => {
    if (s.over) return;
    if (s.meeting === 1) mail(to, "invitation", null, { date: s.call.date }, `invitation:${to}`, agendaKey());
    else mail(to, "second-invitation", null, { date: due(2), motions: standing() }, `second-invitation:${to}`);
  };

  // ---- motions

  const withdraw = (m: Any) => {
    m.status = "withdrawn";
    m.withdrawals = (m.withdrawals ?? 0) + 1;
    if (s.invited !== undefined && m.onAgenda && !s.over) toAll("motion-withdrawn", m.id, {}, `withdrawn:${m.id}:${m.withdrawals}`);
    // Once the meeting has opened nobody can take it over any more.
    if (s.open) m.status = "dead";
    s.votes.delete(m.id);
  };
  const tooLateToSend = (m: Any) => {
    m.status = "late";
    mail(m.by, "motion-late", m.id, {}, `late:${m.id}`);
  };
  const onMotion = (type: string, p: Any, at: number) => {
    const m = motion(p.motion);
    if (type === "motion.sent") {
      if (m.status) return;
      Object.assign(m, { status: "live", by: p.by, text: p.text, title: p.title, changesArticles: !!p.changesArticles, about: p.about, responsible: p.responsible, at });
      m.texts.add(p.text);
      if (s.invited !== undefined || (s.call && at > s.call.date - 28 * DAY)) return tooLateToSend(m);
      if (hasLeft(m.by)) withdraw(m);
      for (const w of m.waiting.splice(0)) onMotion(w.t, w.p, at);
      return;
    }
    if (type === "motion.supported") {
      m.supporters.add(p.by);
      return;
    }
    if (!m.status) {
      m.waiting.push({ t: type, p }); // heard before the motion itself
      return;
    }
    if (type === "motion.changed") {
      if (p.by !== m.by || m.texts.has(p.text) || !["live", "passed", "rejected"].includes(m.status)) return;
      const tooLate = s.invited !== undefined && (s.meeting > 1 || s.open || s.over || at > s.call.date - 15 * DAY || m.status !== "live");
      if (tooLate) return mail(m.by, "change-too-late", m.id, {}, `change-too-late:${m.id}:${JSON.stringify(p.text)}`);
      m.texts.add(p.text);
      m.text = p.text;
      m.version++;
      if (s.invited !== undefined && m.onAgenda) {
        makeAgenda();
        toAll("agenda-changed", m.id, {}, `agenda-changed:${m.id}:${m.version}`, agendaKey());
      }
    } else if (type === "motion.withdrawn") {
      if (p.by === m.by && m.status === "live" && !s.open && !s.over) withdraw(m);
    } else if (type === "motion.takenOver") {
      if (m.status !== "withdrawn" || s.open || s.over || !m.supporters.has(p.by) || !isMember(p.by)) return;
      if (s.invited !== undefined && !m.onAgenda) return; // it never came before the members
      m.by = p.by;
      m.status = "live";
      if (s.invited !== undefined) toAll("motion-stands", m.id, {}, `stands:${m.id}:${m.withdrawals}`);
    }
  };

  // ---- proxies

  const onProxy = (p: Any, at: number) => {
    const { from, to } = p;
    if (!member(from).joined) {
      s.waitingProxy.set(from, { p, at });
      return;
    }
    if (hasLeft(from) || s.proxies.get(from)?.to === to) return;
    const held = [...s.proxies].filter(([giver, x]: Any) => x.to === to && giver !== from).length;
    const late = s.over || s.open || (s.call && at > due(s.meeting)! - 48 * HOUR);
    const why = late ? "late" : from === to || !isMember(to) ? "holder" : held >= 2 ? "full" : undefined;
    if (why) return mail(from, "proxy-refused", null, { to, why }, `proxy-refused:${s.meeting}:${from}:${to}:${why}`);
    const no = (member(from).proxies = (member(from).proxies ?? 0) + 1);
    s.proxies.set(from, { to, no });
    mail(from, "proxy-accepted", null, { to }, `proxy-accepted:${from}:${no}`);
  };
  const voidMail = (giver: string) => mail(giver, "proxy-void", null, {}, `proxy-void:${giver}:${member(giver).proxies}`);

  // ---- tasks

  const findResponsible = (id: string) => {
    const task = s.tasks.get(id);
    if (task.who && hasLeft(task.who) && !s.done.has(id)) {
      act(`motion:${id}`, `find-responsible:${id}`, { op: "office.task", input: { kind: "find-responsible", member: null, about: id, data: {} } });
    }
  };

  // ---- members

  const onLeft = (id: string) => {
    const m = member(id);
    if (m.left) return;
    m.left = true;
    s.room.delete(id);
    s.moves++;
    s.proxies.delete(id);
    s.waitingProxy.delete(id);
    for (const [giver, x] of [...s.proxies] as Any[]) {
      if (x.to !== id) continue;
      s.proxies.delete(giver);
      if (s.over) continue;
      if (s.open) s.voided.add(giver);
      else voidMail(giver);
    }
    for (const x of s.motions.values()) if (x.by === id && x.status === "live" && !s.over) withdraw(x);
    for (const t of s.tasks.keys()) findResponsible(t);
  };

  // ---- the hall

  const present = () => {
    const there = new Set([...s.room].filter((m: Any) => hasVote(m)));
    for (const [giver, x] of s.proxies as Any) {
      if (hasVote(giver) && s.room.has(x.to) && !s.came.has(giver)) there.add(giver);
    }
    return there;
  };
  const quorum = () => s.meeting === 2 || present().size * 3 >= everybody().filter(hasVote).length;
  const openMeeting = (at: number) => {
    if (s.over || s.open || s.invited === undefined) return;
    // The second meeting is on its own day: an opening heard long before is the first one, told again.
    if (s.meeting === 2 && at < due(2)! - DAY) return;
    s.open = true;
    for (const m of s.motions.values()) if (m.status === "withdrawn") m.status = "dead";
  };
  const askToSign = (min: Any, at: number) => {
    min.asked = at;
    const n = ++min.asks;
    act("assembly", `sign:${min.meeting}:${n}`, {
      // Not worth asking any more, if we have not got to it: signed, asked again since, or a later meeting closed.
      stale: () => min.signed !== undefined || min.asks > n || s.minutes.at(-1) !== min,
      op: "office.task",
      input: { kind: "sign-minutes", member: null, about: null, data: { meeting: min.meeting } },
      needs: min.doc,
    });
  };
  const makeMinutes = (min: Any, at: number, correction?: string) => {
    min.doc = `minutes:${min.meeting}:${++min.version}`;
    act("assembly", min.doc, {
      op: "documents.make",
      input: { kind: "minutes", about: null, data: { results: min.results, ...(correction === undefined ? {} : { correction }) } },
    });
    askToSign(min, at);
  };
  const closeMeeting = (at: number) => {
    if (!s.open) return;
    s.open = false;
    s.room.clear();
    s.came.clear();
    s.votes.clear();
    s.lastVote.clear();
    const results = [...s.motions.values()].filter((m: Any) => m.decidedAt === s.meeting).map((m: Any) => ({ motion: m.id, passed: m.status === "passed" }));
    const min = { meeting: s.meeting, version: 0, asks: 0, results, corrections: new Set() };
    s.minutes.push(min);
    makeMinutes(min, at);
    const left = standing();
    if (s.meeting === 1 && left.length) {
      s.meeting = 2;
      for (const m of everybody()) invitation(m);
      for (const giver of s.voided) if (!s.proxies.has(giver)) voidMail(giver);
    } else {
      s.over = true;
      for (const m of s.motions.values()) if (m.status === "live") m.status = "dead";
    }
    s.voided.clear();
  };

  const onHall = (type: string, p: Any, at: number) => {
    // A vote can only be put at an open meeting: if the opening is told after it, the meeting is open all the same.
    if (type === "vote.opened" && s.call && at >= due(s.meeting)! - DAY) openMeeting(at);
    const id = p.motion;
    const m = s.motions.get(id);
    const vote = s.votes.get(id);
    if (type === "vote.opened") {
      if (!s.open || vote || m?.status !== "live" || !m.onAgenda) return;
      if (!quorum()) {
        // The same try told twice has the same people and no coming or going in between: the hall hears it once.
        return tell(id, `no-quorum:open:${id}:${s.meeting}:${s.moves}:${[...present()].sort()}`, "no-quorum", {});
      }
      s.votes.set(id, { no: ++s.tries, ballots: new Map() });
    } else if (type === "ballot.cast") {
      const { by, for: whom, choice } = p;
      const counted = (vote?.ballots ?? s.lastVote.get(id))?.get(whom);
      if (counted && counted.by === by && counted.choice === choice) return; // the same ballot told again
      const holds = by === whom || (s.proxies.get(whom)?.to === by && !s.came.has(whom));
      if (!vote || !s.room.has(by) || !holds || !hasVote(whom) || vote.ballots.has(whom) || m.about === whom) {
        return tell(id, `ballot-refused:${id}:${s.meeting}:${vote?.no ?? "none"}:${by}:${whom}:${choice}`, "ballot-refused", { by, for: whom });
      }
      vote.ballots.set(whom, { by, choice });
    } else if (type === "vote.closed") {
      if (!vote) return;
      s.votes.delete(id);
      s.lastVote.set(id, vote.ballots);
      if (!quorum()) return tell(id, `no-quorum:close:${id}:${vote.no}`, "no-quorum", {});
      const n = (c: string) => [...vote.ballots.values()].filter((b: Any) => b.choice === c).length;
      const [yes, no, abstain] = [n("yes"), n("no"), n("abstain")];
      const passed = m.changesArticles ? yes > 0 && yes * 4 >= (yes + no) * 3 : yes > no;
      const data = { yes, no, abstain, passed };
      m.status = passed ? "passed" : "rejected";
      m.decidedAt = s.meeting;
      act(`motion:${id}`, `result-document:${id}`, { op: "documents.make", input: { kind: "result", about: id, data } });
      tell(id, `result:${id}`, "result", data);
      if (passed) {
        s.tasks.set(id, { who: m.responsible });
        findResponsible(id);
      }
    }
  };

  // ---- one thing heard

  const hear = ({ t: type, p, at }: Any) => {
    if (type === "member.joined") {
      const m = member(p.member);
      if (m.joined) return;
      Object.assign(m, { joined: true, email: p.email, late: s.invited !== undefined });
      if (m.left) return;
      if (s.invited !== undefined) invitation(p.member);
      const waiting = s.waitingProxy.get(p.member);
      s.waitingProxy.delete(p.member);
      if (waiting) onProxy(waiting.p, waiting.at);
    } else if (type === "member.left") onLeft(p.member);
    else if (type === "fee.paid") member(p.member).fee = true;
    else if (type === "meeting.called") {
      if (s.call) return;
      s.call = { date: p.date, at };
      for (const m of s.motions.values()) if (m.status && m.status !== "late" && m.at > p.date - 28 * DAY) tooLateToSend(m);
    } else if (type.startsWith("motion.")) onMotion(type, p, at);
    else if (type === "mail.returned") {
      if (!hasLeft(p.member)) {
        act(`member:${p.member}`, `telephone:${p.member}`, { op: "office.task", input: { kind: "telephone", member: p.member, about: null, data: {} } });
      }
    } else if (type === "attendance.said") s.said.set(p.member, !!p.coming);
    else if (type === "proxy.given") onProxy(p, at);
    else if (type === "proxy.takenBack") {
      s.waitingProxy.delete(p.from);
      if (!s.open) s.proxies.delete(p.from);
    } else if (type === "meeting.opened") openMeeting(at);
    else if (type === "member.arrived" || type === "member.wentHome") {
      // After the first meeting, people can only arrive on the day of the second: anything earlier is old news.
      if (s.over || (s.meeting === 2 && !s.open && at < due(2)! - DAY)) return;
      const arrives = type === "member.arrived";
      if (arrives === s.room.has(p.member) || (arrives && hasLeft(p.member))) return;
      if (arrives) {
        s.room.add(p.member);
        s.came.add(p.member);
      } else s.room.delete(p.member);
      s.moves++;
    } else if (type === "meeting.closed") closeMeeting(at);
    else if (type === "vote.opened" || type === "vote.closed" || type === "ballot.cast") {
      motion(p.motion);
      onHall(type, p, at);
    } else if (type === "minutes.corrected") {
      const min = s.minutes.at(-1);
      if (!min || min.signed !== undefined || min.corrections.has(p.text)) return;
      min.corrections.add(p.text);
      makeMinutes(min, at, p.text);
    } else if (type === "minutes.signed") {
      const min = s.minutes.at(-1);
      if (!min || min.signed !== undefined) return;
      min.signed = at;
      toAll("minutes", null, { meeting: min.meeting }, `minutes-mail:${min.meeting}`, min.doc);
      for (const r of min.results.filter((r: Any) => r.passed)) {
        const task = s.tasks.get(r.motion);
        task.signed = at;
        if (task.who) mail(task.who, "your-task", r.motion, {}, `your-task:${r.motion}`);
      }
    } else if (type === "task.done") s.done.add(p.motion);
  };

  // ---- what comes by the clock alone

  const moments = () => {
    const found: [number, () => void][] = [];
    if (s.call && s.invited === undefined) {
      const t = Math.max(s.call.date - 21 * DAY, s.call.at);
      found.push([t, () => {
        for (const m of s.motions.values()) {
          if (m.status !== "live") continue;
          const support = [...m.supporters].filter((x: Any) => x !== m.by && isMember(x)).length;
          if (support >= 2) m.onAgenda = true;
          else {
            m.status = "unsupported";
            mail(m.by, "motion-unsupported", m.id, {}, `unsupported:${m.id}`);
          }
        }
        s.invited = t;
        makeAgenda();
        for (const m of everybody()) invitation(m);
      }]);
    }
    if (s.invited !== undefined && !s.reminded && s.meeting === 1 && !s.open && !s.over) {
      const t = Math.max(s.call.date - 7 * DAY, s.invited);
      found.push([t, () => {
        s.reminded = true;
        for (const m of everybody()) {
          if (!hasVote(m) || s.said.has(m) || s.proxies.has(m)) continue;
          act(`member:${m}`, `reminder:${m}`, { mail: { kind: "reminder", about: null, data: { date: s.call.date } }, stale: () => s.meeting > 1 || s.open || s.over });
        }
      }]);
    }
    // Only the minutes of the last closed meeting can still be signed.
    const min = s.minutes.at(-1);
    if (min && min.signed === undefined) found.push([min.asked + 14 * DAY, () => askToSign(min, min.asked + 14 * DAY)]);
    for (const [id, task] of s.tasks as Any) {
      if (task.signed === undefined || task.overdue || s.done.has(id) || !task.who || hasLeft(task.who)) continue;
      found.push([task.signed + 60 * DAY, () => {
        task.overdue = true;
        mail(task.who, "task-overdue", id, {}, `overdue:${id}`);
      }]);
    }
    return found.sort((a, b) => a[0] - b[0]);
  };
  const passTime = (until: number) => {
    for (let next = moments()[0]; next && next[0] <= until; next = moments()[0]) next[1]();
  };

  for (const e of Object.values(log)) {
    passTime(e.at);
    hear(e);
  }
  passTime(now);

  return {
    acts: acts.filter((a) => !a.stale?.()),
    next: moments()[0]?.[0] as number | undefined,
    left: (id: string) => hasLeft(id),
    member: (id: string) => s.members.get(id),
  };
}
