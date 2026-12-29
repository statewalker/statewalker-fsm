// scenes.mjs: the inside of each scene of play.json.

const HOUR = 36e5;
const DAY = 24 * HOUR;
const MINUTES = "minutes"; // the one minutes storyline: those of the last meeting closed

// ---- reading the storylines ----

const theGathering = (find) => find("gathering", (g) => g.state !== "-")[0];
const gatheringId = (find) => theGathering(find)?.id;
const members = (find) => find("member", (m) => m.state === "in");
const hasVote = (m) => m.state === "in" && !!m.paid && !m.lateJoiner;
const isOpen = (g) => g.state.startsWith("open");
const phase = (g) => (g.state === "open/second" ? 2 : 1);
const standing = (p) => p.state.startsWith("standing");
const standingMotions = (find) => find("motion", (t) => t.state === "standing");
const inRoom = (get, id) => get("presence", id).state === "here";

/** Who counts towards the quorum, and whether that is at least a third of all with a vote. */
function attendance(get, find) {
  const voters = members(find).filter(hasVote);
  const there = voters.filter((m) => {
    if (inRoom(get, m.id)) return true;
    const p = get("proxy", m.id);
    return p.state === "standing/awake" && get("member", p.to).state === "in" && inRoom(get, p.to);
  });
  return { there: there.map((m) => m.id).sort(), total: voters.length, quorum: there.length * 3 >= voters.length };
}

// ---- saying things ----

/** A mail, or a letter from the office for those without an address. `reason` makes it one message per reason. */
async function send({ call, get }, to, kind, reason, { about = null, data = {}, member = get("member", to) } = {}) {
  const key = `${kind}:${to}:${reason}`;
  if (member.email) await call("mail.send", { to, kind, about, data }, `mail:${key}`);
  else await call("office.task", { kind: "letter", member: to, about, data: { kind, ...data } }, `letter:${key}`);
}

async function sendAll(ctx, kind, reason, options) {
  for (const m of members(ctx.find)) await send(ctx, m.id, kind, reason, { ...options, member: m });
}

const findResponsible = (call, motion) =>
  call("office.task", { kind: "find-responsible", member: null, about: motion, data: {} }, `find-responsible:${motion}`);

/** Tell the maker's withdrawal (or leaving) to everybody; returns the motion's new data. */
async function tellWithdrawn(ctx, motion) {
  const round = (motion.round ?? 0) + 1;
  await sendAll(ctx, "motion-withdrawn", `${motion.id}:${round}`, { about: motion.id });
  return { round };
}

const memberOnly = ({ event }) => ({ member: event.payload.member });
const withGathering = (line, field) => ({ event, find }) => ({ [line]: event.payload[field], gathering: gatheringId(find) });
const onMotion = withGathering("motion", "motion");
const onlyGathering = ({ find }) => ({ gathering: gatheringId(find) });
const onMinutes = () => ({ minutes: MINUTES });
const onTask = ({ event }) => ({ task: event.payload.motion ?? event.payload.id });

// ---- members ----

export const MemberJoins = {
  cast: ({ event, find }) => ({ member: event.payload.member, gathering: gatheringId(find) }),
  async play(ctx) {
    const { event, on, may } = ctx;
    if (may[0] === "heardBefore") return {};
    const { name, email = null } = event.payload;
    const lateJoiner = !["-", "called"].includes(on.gathering.state);
    if (may[0] === "joinsLate") {
      // The same reason as everybody's invitation, so never twice.
      await send(ctx, on.member.id, "invitation", "first", { member: { email }, data: { document: on.gathering.agenda } });
    }
    return { keeps: { member: { name, email, lateJoiner, paid: !!on.member.paid } } };
  },
};

export const MemberPays = {
  cast: memberOnly,
  play({ on, may }) {
    if (may[0] === "paidGone") return {};
    // Before the joining the storyline has not begun: keep the fee all the same.
    return { crowd: [{ storyline: "member", id: on.member.id, keeps: { paid: true } }] };
  },
};

export const MemberLeaves = {
  cast: ({ event }) => ({ member: event.payload.member, presence: event.payload.member }),
};

export const MakerLeaves = {
  cast({ event, find }) {
    const gathering = gatheringId(find);
    return find("motion", (t) => t.by === event.payload.member && ["drafted", "standing"].includes(t.state))
      .map((t) => ({ motion: t.id, gathering }));
  },
  async play(ctx) {
    const { on, may } = ctx;
    if (may[0] !== "withdrawnByLeaving" && may[0] !== "diesInMeeting") return {};
    return { keeps: { motion: await tellWithdrawn(ctx, on.motion) } };
  },
};

export const ProxyPartyLeaves = {
  cast({ event, find }) {
    const who = event.payload.member;
    const gathering = gatheringId(find);
    return find("proxy", (p) => standing(p) && (p.id === who || p.to === who)).map((p) => ({ proxy: p.id, gathering }));
  },
  async play(ctx) {
    const { event, on, may } = ctx;
    const serial = (on.proxy.serial ?? 0) + 1;
    const keeps = { proxy: { serial } };
    if (on.proxy.id === event.payload.member) return { outcome: "giverGone", keeps };
    if (!may.includes("holderGone")) return { outcome: "holderGoneLast", keeps };
    await send(ctx, on.proxy.id, "proxy-void", serial, { data: { to: on.proxy.to } });
    return { outcome: "holderGone", keeps };
  },
};

export const ResponsibleLeaves = {
  cast: ({ event, find }) =>
    find("task", (k) => k.responsible === event.payload.member && ["waiting", "open", "overdue"].includes(k.state))
      .map((k) => ({ task: k.id })),
  async play({ on, may, call }) {
    if (may[0] === "orphaned") await findResponsible(call, on.task.id);
    return {};
  },
};

export const MailComesBack = {
  cast: memberOnly,
  async play({ on, may, call }) {
    if (may.includes("notOurs")) return {};
    if (on.member.phoned) return { outcome: "askedBefore" };
    const member = on.member.id;
    await call("office.task", { kind: "telephone", member, about: null, data: {} }, `telephone:${member}`);
    return { outcome: "phone", keeps: { member: { phoned: true } } };
  },
};

export const SayAttendance = {
  cast: memberOnly,
  play({ event, may }) {
    return may[0] === "noted" ? { keeps: { member: { answer: event.payload.coming ? "yes" : "no" } } } : {};
  },
};

// ---- calling and inviting ----

export const BoardCalls = {
  cast: ({ event, find }) => ({ gathering: gatheringId(find) ?? event.payload.meeting }),
  play({ event, may }) {
    return may[0] === "called" ? { keeps: { gathering: { date: event.payload.date } } } : {};
  },
};

export const Invite = {
  cast: ({ event }) => ({ gathering: event.payload.id }),
  async play(ctx) {
    const { get, find, call } = ctx;
    const stands = [];
    const leftOut = [];
    for (const t of find("motion", (t) => t.state === "drafted")) {
      const supporters = (t.supporters ?? []).filter((s) => s !== t.by && get("member", s).state === "in");
      (supporters.length >= 2 ? stands : leftOut).push({ ...t, supporters });
    }
    const { document } = await call("documents.make",
      { kind: "agenda", about: null, data: { motions: stands.map((t) => t.id) } }, "agenda:invitation");
    await sendAll(ctx, "invitation", "first", { data: { document } });
    for (const t of leftOut) await send(ctx, t.by, "motion-unsupported", t.id, { about: t.id });
    return {
      keeps: { gathering: { agenda: document } },
      crowd: [
        ...stands.map((t) => ({ move: "motion.put", id: t.id, keeps: { supporters: t.supporters } })),
        ...leftOut.map((t) => ({ move: "motion.leaveOut", id: t.id })),
      ],
    };
  },
};

export const Remind = {
  cast: ({ event }) => ({ gathering: event.payload.id }),
  async play(ctx) {
    for (const m of members(ctx.find))
      if (hasVote(m) && !m.answer && !standing(ctx.get("proxy", m.id))) await send(ctx, m.id, "reminder", "first");
    return {};
  },
};

// ---- motions ----

export const MotionArrives = {
  cast: onMotion,
  async play(ctx) {
    const { event, on, may, get, now } = ctx;
    if (may[0] === "repeat") return {};
    const { motion: id, by, title, text, changesArticles, about = null, responsible = null } = event.payload;
    if (get("member", by).state !== "in") return { outcome: "notAMember" };
    const newer = on.motion.earlyText?.[by];
    const keeps = {
      motion: { by, title, text: newer ?? text, changesArticles: !!changesArticles, about, responsible,
        supporters: on.motion.supporters ?? [] },
    };
    if (on.gathering.date !== undefined && now() > on.gathering.date - 28 * DAY) {
      await send(ctx, by, "motion-late", id, { about: id });
      return { outcome: "late", keeps };
    }
    const withdrawn = (on.motion.earlyWithdrawn ?? []).includes(by);
    return { outcome: withdrawn ? "receivedWithdrawn" : "received", keeps };
  },
};

export const MotionSupported = {
  cast: ({ event }) => ({ motion: event.payload.motion }),
  play({ event, on, may }) {
    if (may[0] !== "noted") return {};
    const supporters = [...new Set([...(on.motion.supporters ?? []), event.payload.by])];
    return { crowd: [{ storyline: "motion", id: on.motion.id, keeps: { supporters } }] };
  },
};

export const MotionChanged = {
  cast: onMotion,
  async play(ctx) {
    const { event, on, may, call, now, find } = ctx;
    const { by, text } = event.payload;
    const t = on.motion;
    if (t.state === "-") {
      const earlyText = { ...t.earlyText, [by]: text };
      return { outcome: "noMotion", crowd: [{ storyline: "motion", id: t.id, keeps: { earlyText } }] };
    }
    if (may.includes("noMotion")) return { outcome: "noMotion" };
    if (by !== t.by || text === t.text || on.gathering.state === "over") return { outcome: "ignored" };
    if (t.state === "drafted") return { outcome: "quietly", keeps: { motion: { text } } };
    if (may.includes("agendaAnew") && now() <= on.gathering.date - 15 * DAY) {
      const version = (t.version ?? 0) + 1;
      const { document } = await call("documents.make",
        { kind: "agenda", about: null, data: { motions: standingMotions(find).map((x) => x.id) } },
        `agenda:${t.id}:${version}`);
      await sendAll(ctx, "agenda-changed", `${t.id}:${version}`, { about: t.id, data: { document } });
      return { outcome: "agendaAnew", keeps: { motion: { text, version }, gathering: { agenda: document } } };
    }
    await send(ctx, by, "change-too-late", `${t.id}:${text}`, { about: t.id });
    return { outcome: "refused" };
  },
};

export const MotionWithdrawn = {
  cast: onMotion,
  async play(ctx) {
    const { event, on, may } = ctx;
    const { by } = event.payload;
    const t = on.motion;
    if (t.state === "-") {
      const earlyWithdrawn = [...new Set([...(t.earlyWithdrawn ?? []), by])];
      return { outcome: "nothing", crowd: [{ storyline: "motion", id: t.id, keeps: { earlyWithdrawn } }] };
    }
    if (may.includes("nothing")) return { outcome: "nothing" };
    if (by !== t.by) return { outcome: "notTheirs" };
    if (may.includes("quietly")) return { outcome: "quietly" };
    if (!may.includes("told")) return { outcome: "tooLate" };
    return { outcome: "told", keeps: { motion: await tellWithdrawn(ctx, t) } };
  },
};

export const MotionTakenOver = {
  cast: onMotion,
  async play(ctx) {
    const { event, on, may, get } = ctx;
    const { by } = event.payload;
    const t = on.motion;
    if (may.includes("notWithdrawn")) return { outcome: "notWithdrawn" };
    if (!(t.supporters ?? []).includes(by) || get("member", by).state !== "in") return { outcome: "notSupporter" };
    if (!may.includes("stands")) return { outcome: "tooLate" };
    await sendAll(ctx, "motion-stands", `${t.id}:${t.round}`, { about: t.id });
    return { outcome: "stands", keeps: { motion: { by } } };
  },
};

export const WithdrawnLapses = {
  cast: ({ event, find }) => ({ motion: event.payload.id, gathering: gatheringId(find) }),
};

// ---- proxies ----

export const ProxyGiven = {
  cast: ({ event, find }) => ({ proxy: event.payload.from, gathering: gatheringId(find), member: event.payload.from }),
  async play(ctx) {
    const { event, on, may, get, find, now } = ctx;
    if (may[0] === "notOurs") return {};
    const { from, to } = event.payload;
    if (standing(on.proxy) && on.proxy.to === to) return { outcome: "same" };
    const g = on.gathering;
    const next = g.date === undefined ? Infinity : g.date + (g.state === "between" ? 14 * DAY : 0);
    const held = find("proxy", (p) => standing(p) && p.to === to && p.id !== from).length;
    const why = !may.includes("accepted") || now() > next - 48 * HOUR ? "too late"
      : to === from || get("member", to).state !== "in" ? "not a member who can hold it"
      : held >= 2 ? "holder has two"
      : on.member.lateJoiner ? "giver has no vote at this meeting"
      : null;
    const serial = on.proxy.serial ?? 0;
    if (why) {
      await send(ctx, from, "proxy-refused", `${to}:${why}:${serial}`, { data: { to, why } });
      return { outcome: "refused" };
    }
    await send(ctx, from, "proxy-accepted", `${to}:${serial + 1}`, { data: { to } });
    return { outcome: "accepted", keeps: { proxy: { to, serial: serial + 1 } } };
  },
};

export const ProxyTakenBack = {
  cast: ({ event, find }) => ({ proxy: event.payload.from, gathering: gatheringId(find) }),
  play({ on, may }) {
    return may[0] === "back" ? { keeps: { proxy: { serial: (on.proxy.serial ?? 0) + 1 } } } : {};
  },
};

// ---- the meeting ----

export const ChairOpens = {
  cast: onlyGathering,
  play({ on, may, find, now }) {
    const lapse = () => find("motion", (t) => t.state === "withdrawn").map((t) => ({ move: "motion.abandon", id: t.id }));
    if (may.includes("first")) return { crowd: lapse() };
    if (!may.includes("second")) return {};
    // A repeat of the first opening must not open the second meeting days early.
    if (now() < on.gathering.date + 14 * DAY - 12 * HOUR) return { outcome: "tooEarlyForSecond" };
    return { outcome: "second", crowd: lapse() };
  },
};

export const Arrive = {
  cast: ({ event, find }) => {
    const id = event.payload.member;
    return { member: id, presence: id, proxy: id, gathering: gatheringId(find) };
  },
};

export const GoHome = {
  cast: ({ event }) => ({ presence: event.payload.member }),
};

export const OpenVote = {
  cast: ({ event, find }) => ({ vote: event.payload.motion, motion: event.payload.motion, gathering: gatheringId(find) }),
  async play({ on, may, call, get, find }) {
    const attempt = (on.vote.attempt ?? 0) + 1;
    const keeps = { vote: { attempt, ballots: {} } };
    if (may.includes("opensSecond")) return { outcome: "opensSecond", keeps };
    if (!may.includes("opens")) return {};
    const { there, total, quorum } = attendance(get, find);
    if (quorum) return { outcome: "opens", keeps };
    const about = on.motion.id;
    await call("hall.tell", { kind: "no-quorum", about, data: {} },
      `no-quorum:open:${about}:${attempt}:${total}:${there.join(",")}`);
    return { outcome: "noQuorum" };
  },
};

export const CastBallot = {
  cast: ({ event, find }) => {
    const { motion, by, for: whom } = event.payload;
    return { vote: motion, member: whom, presence: by, proxy: whom, gathering: gatheringId(find) };
  },
  async play({ event, on, may, call, get }) {
    const { motion, by, for: whom, choice } = event.payload;
    const ballots = on.vote.ballots ?? {};
    const cast = Object.hasOwn(ballots, whom) ? ballots[whom] : undefined;
    const refuse = () => call("hall.tell", { kind: "ballot-refused", about: motion, data: { by, for: whom } },
      `ballot-refused:${motion}:${on.vote.attempt ?? 0}:${by}:${whom}:${choice}`);
    if (may[0] === "noVoteOpen") {
      await refuse();
      return {};
    }
    if (cast && cast.by === by && cast.choice === choice) return { outcome: "repeat" };
    const entitled = by === whom || (on.proxy.state === "standing/awake" && on.proxy.to === by);
    const counts = may.includes("counted") && !cast && ["yes", "no", "abstain"].includes(choice)
      && on.presence.state === "here" && get("member", by).state === "in"
      && hasVote(on.member) && entitled && get("motion", motion).about !== whom;
    if (!counts) {
      await refuse();
      return { outcome: "refused" };
    }
    return { outcome: "counted", keeps: { vote: { ballots: { ...ballots, [whom]: { by, choice } } } } };
  },
};

export const CloseVote = {
  cast: ({ event, find }) => {
    const id = event.payload.motion;
    return { vote: id, motion: id, gathering: gatheringId(find), task: id };
  },
  async play({ on, may, call, get, find }) {
    // Only one outcome fits: there is nothing to decide, the states say it all.
    if (!may.includes("rejected")) return {};
    const t = on.motion;
    const attempt = on.vote.attempt;
    if (may.includes("noQuorum") && !attendance(get, find).quorum) {
      await call("hall.tell", { kind: "no-quorum", about: t.id, data: {} }, `no-quorum:close:${t.id}:${attempt}`);
      return { outcome: "noQuorum" };
    }
    const count = { yes: 0, no: 0, abstain: 0 };
    for (const b of Object.values(on.vote.ballots ?? {})) count[b.choice]++;
    const passed = t.changesArticles
      ? count.yes + count.no > 0 && count.yes * 4 >= (count.yes + count.no) * 3
      : count.yes > count.no;
    const data = { ...count, passed };
    await call("documents.make", { kind: "result", about: t.id, data }, `result:${t.id}`);
    await call("hall.tell", { kind: "result", about: t.id, data }, `result:${t.id}`);
    const keeps = { motion: { decidedIn: phase(on.gathering), passed } };
    if (!passed) return { outcome: "rejected", keeps };
    if (!t.responsible) return { outcome: "passedNoTask", keeps };
    keeps.task = { responsible: t.responsible };
    if (on.task.reportedEarly) return { outcome: "passedDone", keeps };
    if (get("member", t.responsible).state === "in") return { outcome: "passed", keeps };
    await findResponsible(call, t.id);
    return { outcome: "passedOrphaned", keeps };
  },
};

export const ChairCloses = {
  cast: ({ find }) => ({ gathering: gatheringId(find), minutes: MINUTES }),
  async play(ctx) {
    const { on, may, call, find, now } = ctx;
    if (may.includes("nothing")) return {};
    const meeting = phase(on.gathering);
    const left = standingMotions(find).map((t) => t.id);
    const outcome = meeting === 2 ? "over" : left.length ? "adjourned" : "allDecided";
    const results = find("motion", (t) => t.decidedIn === meeting).map((t) => ({ motion: t.id, passed: t.passed }));
    const { document } = await call("documents.make", { kind: "minutes", about: null, data: { results } },
      `minutes:${meeting}:1`);
    await call("office.task", { kind: "sign-minutes", member: null, about: null, data: { document } },
      `sign-minutes:${meeting}:1:0`);
    if (outcome === "adjourned") await sendAll(ctx, "second-invitation", "second", { data: { motions: left } });

    const crowd = [
      ...find("vote", (v) => v.state === "open").map((v) => ({ move: "vote.close", id: v.id })),
      ...find("presence", (p) => p.state === "here").map((p) => ({ move: "presence.leave", id: p.id })),
    ];
    if (outcome === "adjourned")
      crowd.push(...find("proxy", (p) => p.state === "standing/asleep").map((p) => ({ move: "proxy.wake", id: p.id })));
    else crowd.push(...find("proxy", standing).map((p) => ({ move: "proxy.end", id: p.id })));
    if (outcome === "over") crowd.push(...left.map((id) => ({ move: "motion.abandon", id })));

    return {
      outcome,
      crowd,
      keeps: { minutes: { meeting, version: 1, results, document, text: null, asked: 0, askAt: now() + 14 * DAY } },
    };
  },
};

// ---- the record and the work ----

export const CorrectMinutes = {
  cast: onMinutes,
  async play({ event, on, may, call, now }) {
    if (may[0] === "fixed") return {};
    const { text } = event.payload;
    const m = on.minutes;
    if (m.text === text) return { outcome: "sameText" };
    const version = m.version + 1;
    const { document } = await call("documents.make",
      { kind: "minutes", about: null, data: { results: m.results, correction: text } },
      `minutes:${m.meeting}:${version}`);
    await call("office.task", { kind: "sign-minutes", member: null, about: null, data: { document } },
      `sign-minutes:${m.meeting}:${version}:0`);
    return { outcome: "anew", keeps: { minutes: { text, version, document, asked: 0, askAt: now() + 14 * DAY } } };
  },
};

export const AskChairAgain = {
  cast: onMinutes,
  async play({ on, call, now }) {
    const m = on.minutes;
    const asked = m.asked + 1;
    await call("office.task", { kind: "sign-minutes", member: null, about: null, data: { document: m.document } },
      `sign-minutes:${m.meeting}:${m.version}:${asked}`);
    return { keeps: { minutes: { asked, askAt: now() + 14 * DAY } } };
  },
};

export const SignMinutes = {
  cast: onMinutes,
  async play(ctx) {
    const { on, may, get } = ctx;
    if (may[0] === "nothing") return {};
    const m = on.minutes;
    await sendAll(ctx, "minutes", m.meeting, { data: { document: m.document } });
    const crowd = [];
    for (const { motion, passed } of m.results) {
      const task = get("task", motion);
      if (!passed || task.state !== "waiting") continue;
      await send(ctx, task.responsible, "your-task", motion, { about: motion });
      crowd.push({ move: "task.assign", id: motion });
    }
    return { crowd };
  },
};

export const TaskDone = {
  cast: onTask,
  play({ on, may }) {
    return may[0] === "early" ? { crowd: [{ storyline: "task", id: on.task.id, keeps: { reportedEarly: true } }] } : {};
  },
};

export const TaskLate = {
  cast: onTask,
  async play(ctx) {
    const { id, responsible } = ctx.on.task;
    await send(ctx, responsible, "task-overdue", id, { about: id });
    return {};
  },
};
