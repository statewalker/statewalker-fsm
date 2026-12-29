// The inside of each scene of play.json. Every message has a key that names its reason, so that a repeated
// report, a failed call or a stop never sends it twice.
const DAY = 864e5;

const is = (x, name) => x.state === name || x.state.startsWith(`${name}/`);
const theMeeting = (find) => find("meeting")[0];
const meetingId = (find) => theMeeting(find)?.id;
/** When the sitting that is going on, or comes next, is due. */
const due = (meeting) => meeting.date + (is(meeting, "second") ? 14 * DAY : 0);
const open = (meeting) => meeting.state === "first/open" || meeting.state === "second/open";

// A scene whose judgement a later moment could turn round makes no call: it keeps what it decided and leaves
// the telling to a cue. A failed call or a stop then repeats the telling, never the judgement.
const scene = (cast, play) => ({
  cast: (c) => cast(c.event.payload, c),
  ...(play ? { play: (c) => play({ ...c, p: c.event.payload, at: c.now() }) } : {}),
});

// ---- members ----
const members = (get, find) => find("member", (m) => is(m, "in"));
const hasVote = (m) => m.state === "in/paid" && !m.afterInvitation;
const inRoom = (get, id) => get("member", id).state.startsWith("in/") && get("presence", id).state === "here";
/** A proxy sleeps for the day once its giver has arrived. */
const asleep = (get, giver) => ["here", "left"].includes(get("presence", giver).state);
/** A letter on one motion stands, and is of use unless its writer has arrived at the meeting today. */
const writtenNow = (get, member, motion) => get("letter", `${member}|${motion}`).state === "good" && !asleep(get, member);

/** One message to one member: a mail, or a letter from the office where there is no address. */
async function send(call, member, kind, key, about = null, data = {}) {
  if (!member?.state?.startsWith("in/")) return;
  const k = `${kind}|${member.id}|${key}`;
  if (member.email) await call("mail.send", { to: member.id, kind, about, data }, k);
  else await call("office.task", { kind: "letter", member: member.id, about, data: { ...data, kind } }, k);
}
/** A message to many: each copy is a cue of its own (PostOne), so it is retried on its own. */
const post = (list, kind, key, about = null, data = {}) =>
  list.map((m) => ({ cue: "post.due", payload: { member: m.id, kind, key, about, data } }));
export const PostOne = scene(
  (p) => ({ member: p.member }),
  async ({ p, on, may, call }) => {
    await send(call, on.member, p.kind, p.key, p.about, p.data);
    return { outcome: may[0] };
  },
);

// ---- motions ----
const onAgenda = (find) => find("motion", (m) => is(m, "agenda"));
const findResponsible = (call, motion, who) =>
  call("office.task", { kind: "find-responsible", member: null, about: motion, data: {} }, `find|${motion}|${who}`);

/** Who counts for the quorum now on this motion, and whether that is a third of all who have a vote. */
function room(get, find, motion) {
  const voters = members(get, find).filter(hasVote);
  const counted = voters.filter((v) => {
    if (inRoom(get, v.id)) return true;
    const proxy = get("proxy", v.id);
    if (proxy.state === "held" && !asleep(get, v.id) && inRoom(get, proxy.to)) return true;
    return writtenNow(get, v.id, motion);
  });
  return { quorum: counted.length * 3 >= voters.length, who: counted.map((v) => v.id).sort().join(",") };
}

// ---- membership ----
async function joins({ p, on, may, call, find }) {
  const outcome = may[0];
  if (outcome === "heardBefore") return { outcome };
  const meeting = theMeeting(find);
  const invited = meeting && (is(meeting, "first") || is(meeting, "second"));
  const keeps = { name: p.name, email: p.email ?? null, afterInvitation: Boolean(meeting && meeting.state !== "called") };
  if (invited) {
    const me = { id: on.member.id, state: "in/unpaid", email: keeps.email };
    const motions = find("motion", (m) => is(m, "agenda") || m.state === "passed" || m.state === "rejected").map((m) => m.id);
    await send(call, me, "invitation", "first", null, { date: meeting.date, motions, document: meeting.agenda });
    if (is(meeting, "second"))
      await send(call, me, "second-invitation", "second", null, { date: due(meeting), motions: onAgenda(find).map((m) => m.id) });
  }
  return { outcome, keeps: { member: keeps } };
}
export const MemberJoins = scene((p, { find }) => ({ member: p.member, meeting: meetingId(find) }), joins);

export const FeePaid = scene((p) => ({ member: p.member }));

export const MemberLeaves = scene(
  (p) => ({ member: p.member, proxy: p.member, presence: p.member }),
  async ({ p, on, may, call, get, find }) => {
    const outcome = may[0];
    if (outcome === "heardBefore") return { outcome };
    const gone = p.member;
    const meeting = theMeeting(find);
    const others = members(get, find).filter((m) => m.id !== gone);
    const crowd = [];
    const cues = [];
    for (const m of find("motion", (m) => m.maker === gone)) {
      if (m.state === "draft") crowd.push({ move: "motion.drop", id: m.id });
      if (!is(m, "agenda")) continue;
      const turn = (m.turn ?? 0) + 1;
      crowd.push({ move: open(meeting) ? "motion.die" : "motion.withdraw", id: m.id, keeps: { turn } });
      cues.push(...post(others, "motion-withdrawn", `${m.id}|${turn}`, m.id));
    }
    // nobody needs to hear of a void proxy once no sitting is left to use a new one
    const tell = !meeting || (meeting.state !== "second/open" && meeting.state !== "over");
    for (const proxy of find("proxy", (x) => x.state === "held" && x.to === gone && x.id !== gone)) {
      crowd.push({ move: "proxy.end", id: proxy.id });
      if (tell) await send(call, get("member", proxy.id), "proxy-void", `${gone}|${proxy.nth}`);
    }
    for (const task of find("task", (t) => t.responsible === gone && ["waiting", "given", "overdue"].includes(t.state))) {
      crowd.push({ move: "task.orphan", id: task.id });
      await findResponsible(call, task.id, gone);
    }
    return { outcome, crowd, cues };
  },
);

export const MailReturns = scene(
  (p) => ({ member: p.member, phone: p.member }),
  async ({ on, may, call }) => {
    if (may[0] === "telephone")
      await call("office.task", { kind: "telephone", member: on.member.id, about: null, data: {} }, `telephone|${on.member.id}`);
    return { outcome: may[0] };
  },
);

export const AttendanceSaid = scene(
  (p) => ({ member: p.member, answer: p.member }),
  async ({ p, may }) => ({ outcome: may[0], ...(may[0] === "noted" ? { keeps: { answer: { coming: p.coming } } } : {}) }),
);

// ---- the meeting and its invitation ----
export const MeetingCalled = scene(
  (p, { find }) => ({ meeting: meetingId(find) ?? p.meeting }),
  async ({ p, may, call, get, find }) => {
    if (may[0] !== "called") return { outcome: may[0] };
    const crowd = [];
    for (const m of find("motion", (m) => m.state === "draft" && m.sentAt > p.date - 28 * DAY)) {
      crowd.push({ move: "motion.late", id: m.id });
      await send(call, get("member", m.maker), "motion-late", m.id, m.id);
    }
    return { outcome: "called", keeps: { meeting: { date: p.date } }, crowd };
  },
);

export const InvitationDue = scene(
  (p, { get }) => (get("meeting", p.id).state === "called" ? { meeting: p.id } : null),
  async ({ on, call, get, find }) => {
    const crowd = [];
    const motions = [];
    for (const m of find("motion", (m) => m.state === "draft")) {
      const supporters = m.supporters.filter((s) => s !== m.maker && get("member", s).state.startsWith("in/"));
      if (supporters.length >= 2) {
        motions.push(m.id);
        crowd.push({ move: "motion.admit", id: m.id });
      } else {
        crowd.push({ move: "motion.unsupport", id: m.id });
        await send(call, get("member", m.maker), "motion-unsupported", m.id, m.id);
      }
    }
    const { document } = await call("documents.make", { kind: "agenda", about: null, data: { motions } }, "agenda|invitation");
    const cues = post(members(get, find), "invitation", "first", null, { date: on.meeting.date, motions, document });
    return { outcome: "invite", keeps: { meeting: { agenda: document } }, crowd, cues };
  },
);

export const ReminderDue = scene(
  (p, { get }) => (get("meeting", p.id).state === "first/invited" ? { meeting: p.id } : null),
  async ({ on, get, find }) => {
    const silent = members(get, find).filter(
      (m) => hasVote(m) && get("answer", m.id).state === "-" && get("proxy", m.id).state !== "held",
    );
    return { outcome: "remind", cues: post(silent, "reminder", "first", null, { date: on.meeting.date }) };
  },
);

// ---- motions ----
export const MotionSent = scene(
  (p, { find }) => ({ motion: p.motion, meeting: meetingId(find), member: p.by }),
  async ({ p, on, may, at }) => {
    const { motion, meeting } = on;
    let outcome = may[0];
    if (may.includes("taken")) {
      if (meeting.state === "called" && at > meeting.date - 28 * DAY) outcome = "tooLate";
      else outcome = motion.earlyWithdrawal?.includes(p.by) ? "withdrawnAlready" : "taken";
    }
    if (outcome === "heardBefore") return { outcome };
    const late = outcome === "tooLate" || outcome === "tooLateInvited";
    return {
      outcome,
      cues: late ? post([on.member], "motion-late", motion.id, motion.id) : [],
      keeps: {
        motion: {
          maker: p.by, title: p.title, text: motion.earlyChange?.[p.by] ?? p.text, changesArticles: Boolean(p.changesArticles),
          about: p.about ?? null, responsible: p.responsible ?? null,
          supporters: (motion.supporters ?? []).filter((s) => s !== p.by), sentAt: at,
        },
      },
    };
  },
);

export const MotionSupported = scene(
  (p) => ({ motion: p.motion, member: p.by }),
  async ({ p, on, may }) => {
    const outcome = may[0];
    // the maker is no supporter of their own motion, and so may not take it over either
    if ((outcome !== "first" && outcome !== "noted") || p.by === on.motion.maker) return { outcome };
    return { outcome, keeps: { motion: { supporters: [...new Set([...(on.motion.supporters ?? []), p.by])] } } };
  },
);

export const MotionChanged = scene(
  (p, { find }) => ({ motion: p.motion, meeting: meetingId(find) }),
  async ({ p, on, may, get, find, at }) => {
    const { motion, meeting } = on;
    if (may[0] === "first" || may[0] === "keptEarly")
      return { outcome: may[0], keeps: { motion: { earlyChange: { ...motion.earlyChange, [p.by]: p.text } } } };
    if (may[0] === "ignored") return { outcome: "ignored" };
    const theirs = p.by === motion.maker;
    // only the text it has now is a report heard again: going back to an earlier wording is a change
    const news = theirs && p.text !== motion.text;
    const keeps = { motion: { text: p.text } };
    if (motion.state === "draft") {
      if (!theirs) return { outcome: "notTheirDraft" };
      return { outcome: "quietly", ...(news ? { keeps } : {}) };
    }
    const decided = may.includes("tooLateDecided");
    if (!news) return { outcome: decided ? "ignoredDecided" : "ignoredOnAgenda" };
    if (may.includes("anew") && at <= meeting.date - 15 * DAY) {
      const version = (meeting.agendaVersion ?? 0) + 1;
      const motions = onAgenda(find).map((m) => m.id);
      // letters on the old text are void: each writer is told, and may write again
      const letters = find("letter", (l) => l.motion === motion.id && l.state === "good");
      const crowd = letters.map((l) => ({ move: "letter.void", id: l.id }));
      const cues = [
        { cue: "agenda.due", payload: { motion: motion.id, version, motions } },
        ...post(letters.map((l) => ({ id: l.member })), "letter-void", `${motion.id}|${version}`, motion.id),
      ];
      return { outcome: "anew", keeps: { ...keeps, meeting: { agendaVersion: version } }, crowd, cues };
    }
    const cues = post([get("member", motion.maker)], "change-too-late", `${motion.id}|${p.text}`, motion.id);
    return { outcome: decided ? "tooLateDecided" : "tooLate", cues };
  },
);

export const AgendaAnew = scene(
  (p, { find }) => ({ meeting: meetingId(find) }),
  async ({ p, call, get, find }) => {
    const { motion, version, motions } = p;
    const { document } = await call("documents.make", { kind: "agenda", about: null, data: { motions } }, `agenda|${version}`);
    const cues = post(members(get, find), "agenda-changed", `${motion}|${version}`, motion, { document });
    return { outcome: "made", keeps: { meeting: { agenda: document } }, cues };
  },
);

export const MotionWithdrawn = scene(
  (p, { find }) => ({ motion: p.motion, meeting: meetingId(find) }),
  async ({ p, on, may, call, get, find }) => {
    const { motion } = on;
    if (may[0] === "first" || may[0] === "keptEarly")
      return { outcome: may[0], keeps: { motion: { earlyWithdrawal: [...(motion.earlyWithdrawal ?? []), p.by] } } };
    if (may[0] === "nothing") return { outcome: "nothing" };
    if (p.by !== motion.maker) return { outcome: "notTheirs" };
    const outcome = may.find((o) => o !== "notTheirs");
    if (outcome !== "withdrawn") return { outcome };
    const turn = (motion.turn ?? 0) + 1;
    const cues = post(members(get, find), "motion-withdrawn", `${motion.id}|${turn}`, motion.id);
    return { outcome, keeps: { motion: { turn } }, cues };
  },
);

export const MotionTakenOver = scene(
  (p, { find }) => ({ motion: p.motion, meeting: meetingId(find), member: p.by }),
  async ({ p, on, may, call, get, find }) => {
    const { motion } = on;
    if (!may.includes("stands")) return { outcome: may[0] };
    if (!motion.supporters.includes(p.by)) return { outcome: "notSupporter" };
    const turn = (motion.turn ?? 0) + 1;
    const cues = post(members(get, find), "motion-stands", `${motion.id}|${turn}`, motion.id);
    return { outcome: "stands", keeps: { motion: { maker: p.by, turn } }, cues };
  },
);

// ---- proxies ----
export const ProxyGiven = scene(
  (p, { find }) => ({ proxy: p.from, member: p.from, meeting: meetingId(find) }),
  async ({ p, on, may, get, find, at }) => {
    const { proxy, member, meeting } = on;
    if (may[0] === "nobody") return { outcome: "nobody" };
    if (may.includes("same") && proxy.to === p.to) return { outcome: "same" };
    const nth = proxy.nth ?? 0;
    let why = null;
    if (may.includes("refusedNow")) why = "no sitting to use it";
    else if (meeting.state !== "-" && at > due(meeting) - 2 * DAY) why = "late";
    else if (p.to === p.from) why = "to oneself";
    else if (!get("member", p.to).state.startsWith("in/")) why = "holder is no member";
    else if (member.afterInvitation) why = "no vote at this meeting";
    else if (find("proxy", (x) => x.state === "held" && x.to === p.to && x.id !== p.from).length >= 2) why = "holder has two";
    if (why) {
      // each sitting has its own limit, so a refusal for one is no repeat of a refusal for the other
      const sitting = meeting.state === "over" ? "over" : is(meeting, "second") ? 2 : 1;
      const cues = post([member], "proxy-refused", `${p.to}|${nth}|${sitting}|${why}`, null, { to: p.to, why });
      return { outcome: may.includes("refusedNow") ? "refusedNow" : "refused", cues };
    }
    const cues = post([member], "proxy-accepted", `${nth + 1}`, null, { to: p.to });
    // a proxy that we accept voids all the giver's letters, and no word is said about it
    const crowd = find("letter", (l) => l.member === p.from && l.state === "good").map((l) => ({ move: "letter.void", id: l.id }));
    return { outcome: "accepted", keeps: { proxy: { to: p.to, nth: nth + 1 } }, cues, crowd };
  },
);

export const ProxyTakenBack = scene((p, { find }) => ({ proxy: p.from, meeting: meetingId(find) }));

// ---- at the meeting ----
export const MeetingOpens = scene(
  (p, { find }) => ({ meeting: meetingId(find) }),
  async ({ on, may, find, at }) => {
    if (may[0] === "nothing") return { outcome: "nothing" };
    if (at < due(on.meeting) - DAY) return { outcome: "early" };
    const crowd = find("motion", (m) => m.state === "withdrawn").map((m) => ({ move: "motion.die", id: m.id }));
    return { outcome: may.find((o) => o !== "early"), crowd };
  },
);

/** Arriving and going home count only when a sitting is open or due within a day. */
function door(moving, { on, may, at }) {
  if (!may.includes(moving)) return { outcome: may[0] };
  const today = open(on.meeting) || at >= due(on.meeting) - DAY;
  return { outcome: today ? moving : "notToday" };
}
const atTheDoor = (p, { find }) => ({ member: p.member, presence: p.member, meeting: meetingId(find) });
export const MemberArrives = scene(atTheDoor, async (c) => door("arrives", c));
export const MemberGoesHome = scene(atTheDoor, async (c) => door("goes", c));

// ---- letters: a vote by letter, taken before the sitting it is for ----
/** Letters are taken until this long before the sitting they are for. */
const LETTER_LAST = 2 * DAY;
export const LetterVoted = scene(
  (p, { find }) => ({
    letter: p.member && p.motion ? `${p.member}|${p.motion}` : undefined,
    motion: p.motion,
    meeting: meetingId(find),
    member: p.member,
  }),
  async ({ p, on, get, at }) => {
    if (!on.member.state.startsWith("in/")) return { outcome: "nobody" };
    if (on.letter.state === "good" && on.letter.choice === p.choice) return { outcome: "same" };
    const taking =
      ["first/invited", "first/reminded", "second/waiting"].includes(on.meeting.state) &&
      at <= due(on.meeting) - LETTER_LAST;
    const why = !is(on.motion, "agenda")
      ? "not on the agenda"
      : !taking
        ? "late"
        : on.member.afterInvitation
          ? "joined after the invitation"
          : on.motion.about === p.member
            ? "the motion is about them"
            : get("proxy", p.member).state === "held"
              ? "a proxy of theirs stands"
              : null;
    if (why) {
      // a refusal changes nothing; the writer is told once for each reason
      const cues = post([{ id: p.member }], "letter-refused", `${p.motion}|${why}|${p.choice}`, p.motion);
      return { outcome: "refused", cues };
    }
    const nth = (on.letter.nth ?? 0) + 1;
    return {
      outcome: "accepted",
      keeps: { letter: { member: p.member, motion: p.motion, choice: p.choice, nth } },
      cues: post([{ id: p.member }], "letter-accepted", `${p.motion}|${nth}`, p.motion),
    };
  },
);

export const VoteOpens = scene(
  (p, { find }) => ({ motion: p.motion, meeting: meetingId(find) }),
  async ({ on, may, call, get, find }) => {
    const { motion, meeting } = on;
    if (!may.includes("opens")) return { outcome: may[0] };
    const { quorum, who } = room(get, find, motion.id);
    if (meeting.state === "first/open" && !quorum) {
      // keyed by who is there: a report heard again says nothing, a new try with others present does
      await call("hall.tell", { kind: "no-quorum", about: motion.id, data: {} }, `no-quorum|open|${motion.id}|${who}`);
      return { outcome: "noQuorum" };
    }
    return { outcome: "opens", keeps: { motion: { ballots: {}, round: (motion.round ?? 0) + 1 } } };
  },
);

export const BallotCast = scene(
  (p, { find }) => ({ motion: p.motion, meeting: meetingId(find) }),
  async ({ p, on, may, call, get }) => {
    const { motion } = on;
    const kept = motion.ballots?.[p.for];
    if (kept && kept.by === p.by && kept.choice === p.choice) return { outcome: "repeated" };
    const proxy = get("proxy", p.for);
    // a letter that stands for this member is not to be voted for by anybody else
    const lettered = p.by !== p.for && writtenNow(get, p.for, p.motion);
    const allowed =
      may.includes("counted") &&
      !kept &&
      !lettered &&
      inRoom(get, p.by) &&
      hasVote(get("member", p.for)) &&
      motion.about !== p.for &&
      (p.by === p.for || (proxy.state === "held" && proxy.to === p.by && !asleep(get, p.for))) &&
      ["yes", "no", "abstain"].includes(p.choice);
    if (allowed)
      return { outcome: "counted", keeps: { motion: { ballots: { ...motion.ballots, [p.for]: { by: p.by, choice: p.choice } } } } };
    await call(
      "hall.tell",
      { kind: "ballot-refused", about: p.motion, data: { by: p.by, for: p.for } },
      `refused|${p.motion}|${motion.round ?? 0}|${p.by}|${p.for}|${p.choice}`,
    );
    return { outcome: may.includes("noVote") ? "noVote" : "refused" };
  },
);

export const VoteCloses = scene(
  (p, { get, find }) => ({
    motion: p.motion,
    meeting: meetingId(find),
    task: p.motion,
    member: get("motion", p.motion).responsible ?? undefined,
  }),
  async ({ on, may, call, get, find }) => {
    const { motion, meeting } = on;
    if (may[0] === "nothing") return { outcome: "nothing" };
    if (meeting.state === "first/open" && !room(get, find, motion.id).quorum) {
      await call("hall.tell", { kind: "no-quorum", about: motion.id, data: {} }, `no-quorum|close|${motion.id}|${motion.round}`);
      return { outcome: "noQuorum" };
    }
    const data = { yes: 0, no: 0, abstain: 0 };
    for (const [voter, ballot] of Object.entries(motion.ballots))
      if (get("member", voter).state !== "gone") data[ballot.choice]++;
    // letters that stand count with the ballots: for each member with a vote now, not in the room today, and not cast for already
    for (const l of find("letter", (x) => x.motion === motion.id && x.state === "good")) {
      if (motion.ballots[l.member] || !hasVote(get("member", l.member)) || asleep(get, l.member)) continue;
      data[l.choice]++;
    }
    data.passed = motion.changesArticles ? data.yes > 0 && data.yes * 4 >= (data.yes + data.no) * 3 : data.yes > data.no;
    await call("documents.make", { kind: "result", about: motion.id, data }, `result|${motion.id}`);
    await call("hall.tell", { kind: "result", about: motion.id, data }, `tell-result|${motion.id}`);
    const keeps = { motion: { sitting: is(meeting, "first") ? 1 : 2 } };
    if (!data.passed) return { outcome: "rejected", keeps };
    const outcome = may.find((o) => o.startsWith("passed"));
    if (outcome !== "passedDone") keeps.task = { responsible: motion.responsible };
    if (outcome === "passedOrphan") await findResponsible(call, motion.id, motion.responsible);
    return { outcome, keeps };
  },
);

// ---- closing and the minutes ----
async function makeMinutes(call, sitting, version, results, text) {
  const data = { results, ...(text === null ? {} : { correction: text }) };
  await call("documents.make", { kind: "minutes", about: null, data }, `minutes|${sitting}|${version}`);
}
const askToSign = (call, sitting, version) =>
  call("office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign|${sitting}|${version}`);

export const MeetingCloses = scene(
  (p, { find }) => {
    const meeting = meetingId(find);
    const motion = onAgenda(find)[0] ?? find("motion", (m) => m.state === "withdrawn")[0];
    return { meeting, minutes: meeting, motion: motion?.id };
  },
  async ({ on, may, call, get, find, at }) => {
    const { meeting, minutes, motion } = on;
    if (may[0] === "nothing") return { outcome: "nothing" };
    if (!open(meeting) && at < due(meeting)) return { outcome: "early" };
    const outcome = may.find((o) => o !== "early");
    const second = is(meeting, "second");
    const carried = !second && is(motion, "agenda") ? onAgenda(find).map((m) => m.id) : [];
    const crowd = [];
    for (const m of find("motion", (m) => m.id !== motion.id)) {
      if (carried.includes(m.id)) {
        if (m.state === "agenda/voting") crowd.push({ move: "motion.voidVote", id: m.id });
      } else if (is(m, "agenda") || m.state === "withdrawn") crowd.push({ move: "motion.die", id: m.id });
    }
    for (const x of find("presence", (x) => x.state === "here" || x.state === "left")) crowd.push({ move: "presence.clear", id: x.id });
    const cues = carried.length
      ? post(members(get, find), "second-invitation", "second", null, { date: meeting.date + 14 * DAY, motions: carried })
      : [];

    const sitting = second ? 2 : 1;
    const results = [
      ...(minutes.state === "unsigned" ? minutes.results : []),
      ...find("motion", (m) => (m.state === "passed" || m.state === "rejected") && m.sitting === sitting).map((m) => ({
        motion: m.id,
        passed: m.state === "passed",
      })),
    ];
    await makeMinutes(call, sitting, 0, results, null);
    await askToSign(call, sitting, 0);
    return { outcome, crowd, cues, keeps: { minutes: { askedAt: at, sitting, results, version: 0, text: null } } };
  },
);

/** Asks the chair once more; the document is made anew only for a correction. */
async function again({ on, call, at }, text) {
  const { sitting, results } = on.minutes;
  const version = on.minutes.version + 1;
  if (text !== on.minutes.text) await makeMinutes(call, sitting, version, results, text);
  await askToSign(call, sitting, version);
  return { minutes: { askedAt: at, version, text } };
}

export const MinutesCorrected = scene(
  (p, { find }) => ({ minutes: meetingId(find) }),
  async (c) => {
    if (c.may[0] === "fixed") return { outcome: "fixed" };
    if (c.p.text === c.on.minutes.text) return { outcome: "same" };
    return { outcome: "anew", keeps: await again(c, c.p.text) };
  },
);

export const SignDue = scene(
  (p, { get, now }) => {
    const minutes = get("minutes", p.id);
    return minutes.state === "unsigned" && now() >= minutes.askedAt + 14 * DAY ? { minutes: p.id } : null;
  },
  async (c) => ({ outcome: "ask", keeps: await again(c, c.on.minutes.text) }),
);

export const MinutesSigned = scene(
  (p, { find }) => ({ minutes: meetingId(find) }),
  async ({ on, may, call, get, find }) => {
    if (may[0] !== "signed") return { outcome: may[0] };
    const { sitting, results } = on.minutes;
    const cues = post(members(get, find), "minutes", `${sitting}`, null, { results });
    const crowd = [];
    for (const { motion, passed } of results) {
      const task = get("task", motion);
      if (!passed || task.state !== "waiting") continue;
      crowd.push({ move: "task.give", id: motion });
      await send(call, get("member", task.responsible), "your-task", motion, motion);
    }
    return { outcome: "signed", crowd, cues };
  },
);

// ---- tasks ----
export const TaskDone = scene((p) => ({ task: p.motion }));

export const OverdueDue = scene(
  (p, { get }) => (get("task", p.id).state === "given" ? { task: p.id } : null),
  async ({ on, call, get }) => {
    await send(call, get("member", on.task.responsible), "task-overdue", on.task.id, on.task.id);
    return { outcome: "overdue" };
  },
);
