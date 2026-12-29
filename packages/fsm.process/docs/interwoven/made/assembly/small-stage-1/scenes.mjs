// scenes.mjs: the inside of each scene of play.json.
// Each scene sees only its own storylines (get/find read any, but only `on` and the moves
// named in play.json change state). Outside systems are reached through `call` only.

// The general assembly is one meeting: all its storylines use this id.
const ASM = "assembly";
const DAY = 864e5;
const HOUR = 36e5;

// ---- helpers ---------------------------------------------------------------

const isMember = (x) => x.state === "unpaid" || x.state === "paid";

// A member has a vote at this meeting: paid, and joined no later than the invitation.
const entitled = (m, meeting) =>
  m.state === "paid" &&
  m.joinedAt !== undefined &&
  (meeting.invitedAt === null || meeting.invitedAt === undefined || m.joinedAt <= meeting.invitedAt);

const VOTES = ["yes", "no", "abstain"];

// Mail goes by mail, or by letter from the office when the member has no address.
// The key is made from the event, so a repeated event never sends the same thing twice.
async function send(api, to, kind, about, data = {}, email) {
  const addr = email !== undefined ? email : api.get("member", to).email;
  const key = `${api.event.id}:${kind}:${about ?? ""}:${to}`;
  if (addr === null) {
    return api.call("office.task", { kind: "letter", member: to, about: about ?? null, data: { kind, ...data } }, key);
  }
  return api.call("mail.send", { to, kind, about: about ?? null, data }, key);
}

// Mail to every member who has joined and not left. A member who has paid but not yet joined has no address on record.
async function sendAll(api, kind, about, data = {}) {
  for (const m of api.find("member", (x) => isMember(x) && x.joinedAt !== undefined)) {
    await send(api, m.id, kind, about, data);
  }
}

async function task(api, kind, member, about, data = {}, key) {
  return api.call(
    "office.task",
    { kind, member: member ?? null, about: about ?? null, data },
    key ?? `${api.event.id}:task:${kind}:${member ?? ""}:${about ?? ""}`
  );
}

async function document(api, kind, about, data, key) {
  return api.call("documents.make", { kind, about: about ?? null, data }, key ?? `${api.event.id}:doc:${kind}:${about ?? ""}`);
}

async function hall(api, kind, about, data = {}) {
  return api.call("hall.tell", { kind, about: about ?? null, data }, `${api.event.id}:hall:${kind}:${about ?? ""}:${JSON.stringify(data)}`);
}

// Counts the room at a vote opening or closing (play.json: quorum is a third of those with a vote).
// Only members who have not left are in the room. At the second meeting no quorum is needed.
function quorum(api) {
  const meeting = api.get("meeting", ASM);
  const voters = api.find("member", (m) => entitled(m, meeting));
  const room = new Set(api.find("member", (m) => isMember(m) && m.inRoom === true).map((m) => m.id));
  const proxies = api.find("proxy", (p) => p.state === "given" && room.has(p.to));
  const counted = voters.filter((m) => room.has(m.id) || proxies.some((p) => p.id === m.id));
  const second = meeting.state === "open/second";
  return { total: voters.length, present: counted.length, ok: second || counted.length * 3 >= voters.length };
}

function tally(votes) {
  const t = { yes: 0, no: 0, abstain: 0 };
  for (const c of Object.values(votes ?? {})) if (VOTES.includes(c)) t[c]++;
  return t;
}

// More yes than no; for a change of the articles, three quarters of yes and no, and at least one yes.
const passes = (t, articles) => (articles ? t.yes >= 1 && t.yes >= 0.75 * (t.yes + t.no) : t.yes > t.no);

// Supporters that count: members other than the maker.
const supportersOf = (api, motion) =>
  (motion.supporters ?? []).filter((s) => s !== motion.maker && isMember(api.get("member", s)));

const rest = () => ({});

// ---- members ---------------------------------------------------------------

export const MemberJoins = {
  cast: ({ event }) => ({ member: event.payload.member, meeting: ASM }),
  async play(api) {
    if (api.may.length === 1 && api.may[0] === "again") return rest();
    // A repeated join report: the member has already joined, so nothing changes.
    if (api.on.member.joinedAt !== undefined) return rest();
    const p = api.event.payload;
    const keeps = {
      member: { name: p.name, email: p.email, joinedAt: api.now(), inRoom: false, coming: "unsaid", telephoned: false },
    };
    // Joined after the invitation: it goes out at once, and the member has no vote at this meeting.
    if (api.may.includes("joinLate") || api.may.includes("paidEarlierLate")) {
      await send(api, p.member, "invitation", null, { agenda: api.on.meeting.agenda ?? null }, p.email);
    }
    return { keeps };
  },
};

export const MemberPays = {
  cast: ({ event }) => ({ member: event.payload.member }),
};

export const MemberLeaves = {
  cast: ({ event }) => ({ member: event.payload.member }),
  play(api) {
    if (!api.may.includes("leaves")) return rest();
    const member = api.event.payload.member;
    // Each storyline the departure touches is cued; the scenes for them decide what happens.
    return {
      cues: [
        { cue: "motion.makerLeft", payload: { member } },
        { cue: "motion.responsibleLeft", payload: { member } },
        { cue: "proxy.holderLeft", payload: { member } },
        { cue: "proxy.giverLeft", payload: { member } },
      ],
    };
  },
};

export const AttendanceSaid = {
  cast: ({ event }) => ({ member: event.payload.member }),
  play(api) {
    if (!api.may.includes("said")) return rest();
    return { keeps: { member: { coming: api.event.payload.coming ? "yes" : "no" } } };
  },
};

export const MailReturned = {
  cast: ({ event }) => ({ member: event.payload.member }),
  async play(api) {
    const member = api.event.payload.member;
    if (!api.may.includes("telephone") && !api.may.includes("alreadyTelephoned")) return rest();
    if (api.on.member.telephoned) return { outcome: "alreadyTelephoned" };
    // Telephoned once per member, however many mails come back: the key is the member alone.
    await api.call("office.task", { kind: "telephone", member, about: null, data: {} }, `telephone:${member}`);
    return { outcome: "telephone", keeps: { member: { telephoned: true } } };
  },
};

export const MemberArrives = {
  cast: ({ event }) => ({ member: event.payload.member, proxy: event.payload.member }),
  play(api) {
    if (api.may.length === 1 && api.may[0] === "else") return rest();
    return { keeps: { member: { inRoom: true } } };
  },
};

export const MemberWentHome = {
  cast: ({ event }) => ({ member: event.payload.member }),
  play(api) {
    if (!api.may.includes("wentHome")) return rest();
    return { keeps: { member: { inRoom: false } } };
  },
};

// ---- proxies ---------------------------------------------------------------

export const ProxyGiven = {
  cast: ({ event }) => ({ proxy: event.payload.from, member: event.payload.from }),
  async play(api) {
    const from = api.event.payload.from;
    const to = api.event.payload.to;
    if (!isMember(api.on.member)) return rest(); // a left member gives nothing
    if (api.on.proxy.state === "asleep") {
      await send(api, from, "proxy-refused", null);
      return { outcome: "refusedAsleep" };
    }
    // A repeated report of the proxy already in force: it changes nothing and is not accepted again.
    if (api.on.proxy.state === "given" && api.on.proxy.to === to) return { outcome: "sameHolderAgain" };
    const replacing = api.on.proxy.state === "given";
    // The giver is in the room: the proxy is refused. Otherwise: the deadline is the meeting that is next (the second, after the first closes, has its own date).
    const meeting = api.get("meeting", ASM);
    const inTime = meeting.date === undefined || meeting.date === null || api.now() <= Number(meeting.date) - 2 * DAY;
    // Nobody holds more than two: asleep proxies count, as they are still held.
    const holds = api.find("proxy", (p) => (p.state === "given" || p.state === "asleep") && p.to === to && p.id !== from).length;
    const holderOk = to !== from && isMember(api.get("member", to)) && holds < 2;
    const accepted = inTime && holderOk && api.on.member.inRoom !== true;
    if (!accepted) {
      await send(api, from, "proxy-refused", null);
      return { outcome: replacing ? "refusedKeepsOld" : "refusedNew" };
    }
    await send(api, from, "proxy-accepted", null);
    return { outcome: replacing ? "replaced" : "given", keeps: { proxy: { to } } };
  },
};

export const ProxyTakenBack = {
  cast: ({ event }) => ({ proxy: event.payload.from }),
  play(api) {
    const meeting = api.get("meeting", ASM);
    // A proxy can be taken back until the meeting opens: not while it is open, nor after the assembly closed.
    const over = meeting.state.startsWith("open") || meeting.state === "closed";
    if (!api.may.includes("takenBack")) return rest();
    return { outcome: over ? "tooLate" : "takenBack" };
  },
};

// Proxies this departed member holds, while in force: each giver's proxy is one parts of the cast.
export const ProxyHolderLeft = {
  cast: ({ event, find }) =>
    find("proxy", (p) => (p.state === "given" || p.state === "asleep") && p.to === event.payload.member).map((p) => ({
      proxy: p.id,
      meeting: ASM,
    })),
  async play(api) {
    const meeting = api.get("meeting", ASM);
    // Before the meeting opens the giver is told proxy-void; once it is open or closed the proxy ends silently.
    if (["-", "called", "invited", "waiting"].includes(meeting.state)) {
      await send(api, api.on.proxy.id, "proxy-void", null);
      return { outcome: "voided" };
    }
    return { outcome: "voidedLater" };
  },
};

export const ProxyGiverLeft = {
  cast: ({ event }) => ({ proxy: event.payload.member }),
};

export const ProxyWake = {
  cast: ({ find }) => find("proxy", (p) => p.state === "asleep").map((p) => ({ proxy: p.id })),
};

// ---- motions before the invitation ---------------------------------------

export const MotionSent = {
  cast: ({ event }) => ({ motion: event.payload.motion, meeting: ASM }),
  async play(api) {
    if (api.may.length === 1 && api.may[0] === "again") return rest();
    const { payload } = api.event;
    const meeting = api.get("meeting", ASM);
    const motion = api.on.motion;
    const senderIsMember = isMember(api.get("member", payload.by));
    if (!senderIsMember) return { outcome: "refusedSender" };
    const keeps = {
      motion: {
        maker: payload.by,
        text: payload.text,
        changesArticles: !!payload.changesArticles,
        about: payload.about ?? null,
        responsible: payload.responsible ?? null,
        supporters: motion.supporters ?? [],
        votes: {},
        changedAt: null,
        decidedAt: null,
      },
    };
    const after = ["invited", "waiting", "open", "closed"].some((s) => meeting.state === s || meeting.state.startsWith(`${s}/`));
    if (after) {
      await send(api, payload.by, "motion-late", payload.motion);
      return { outcome: "lateAfterInvite", keeps };
    }
    const late = meeting.date !== undefined && meeting.date !== null && api.now() > Number(meeting.date) - 28 * DAY;
    if (late) {
      await send(api, payload.by, "motion-late", payload.motion);
      return { outcome: "lateBeforeInvite", keeps };
    }
    return { outcome: "received", keeps };
  },
};

export const MotionSupported = {
  cast: ({ event }) => ({ motion: event.payload.motion }),
  play(api) {
    const { by } = api.event.payload;
    const motion = api.on.motion;
    if (motion.state === "-") {
      return { outcome: "heardFirst", keeps: { motion: { supporters: isMember(api.get("member", by)) ? [by] : [] } } };
    }
    if (!api.may.includes("supports")) return rest();
    const list = motion.supporters ?? [];
    const add = by !== motion.maker && isMember(api.get("member", by)) && !list.includes(by);
    return { outcome: "supports", keeps: { motion: { supporters: add ? [...list, by] : list } } };
  },
};

export const MotionChanged = {
  cast({ event, get }) {
    const m = get("motion", event.payload.motion);
    // Only the maker's change counts; a change before the motion is sent has no maker yet.
    if (m.maker === undefined || m.maker !== event.payload.by) return null;
    return { motion: event.payload.motion, meeting: ASM };
  },
  async play(api) {
    const motion = api.on.motion;
    const meeting = api.get("meeting", ASM);
    const text = api.event.payload.text;
    const id = api.event.payload.motion;
    // A repeated report of the same text is the same change: nothing more happens.
    if (text === motion.text || (motion.refusedText !== undefined && text === motion.refusedText)) return rest();
    if (motion.state === "draft") return { outcome: "changedInDraft", keeps: { motion: { text, changedAt: api.now() } } };
    if (!motion.state.startsWith("agenda")) return rest();
    if (meeting.state === "invited") {
      const inTime = api.now() <= Number(meeting.date) - 15 * DAY;
      if (!inTime) {
        await send(api, motion.maker, "change-too-late", id, { text });
        return { outcome: "changeTooLate", keeps: { motion: { refusedText: text } } };
      }
      const doc = await document(api, "agenda", null, { motions: api.find("motion", (x) => x.state.startsWith("agenda")).map((x) => x.id) });
      await sendAll(api, "agenda-changed", id, { text });
      return {
        outcome: "changedOnAgenda",
        keeps: { motion: { text, changedAt: api.now() }, meeting: { agenda: doc.document } },
      };
    }
    await send(api, motion.maker, "change-too-late", id, { text });
    return { outcome: "changeTooLateLater", keeps: { motion: { refusedText: text } } };
  },
};

export const MotionWithdrawn = {
  cast({ event, get }) {
    const m = get("motion", event.payload.motion);
    if (m.maker === undefined || m.maker !== event.payload.by) return null;
    return { motion: event.payload.motion, meeting: ASM };
  },
  async play(api) {
    const motion = api.on.motion;
    const meeting = api.get("meeting", ASM);
    if (motion.state === "draft") return { outcome: "withdrawnBeforeInvite" };
    if (motion.state === "agenda/waiting" && (meeting.state === "invited" || meeting.state === "waiting")) {
      await sendAll(api, "motion-withdrawn", api.event.payload.motion);
      return { outcome: "withdrawnAfterInvite" };
    }
    return rest();
  },
};

export const MotionTakenOver = {
  cast({ event, get }) {
    const m = get("motion", event.payload.motion);
    // Only a supporter who is still a member may take it over.
    if (!(m.supporters ?? []).includes(event.payload.by)) return null;
    if (!isMember(get("member", event.payload.by))) return null;
    return { motion: event.payload.motion, meeting: ASM };
  },
  async play(api) {
    const motion = api.on.motion;
    const meeting = api.get("meeting", ASM);
    const by = api.event.payload.by;
    const after = meeting.state === "invited" || meeting.state === "waiting";
    if (meeting.state.startsWith("open") || meeting.state === "closed") return rest();
    if (motion.state === "withdrawn/draft" && !after) return { outcome: "takeOverBeforeInvite", keeps: { motion: { maker: by } } };
    if (motion.state === "withdrawn/draft" && after) {
      await sendAll(api, "motion-stands", api.event.payload.motion);
      return { outcome: "takeOverDraftAfterInvite", keeps: { motion: { maker: by } } };
    }
    if (motion.state === "withdrawn/agenda" && after) {
      await sendAll(api, "motion-stands", api.event.payload.motion);
      return { outcome: "takeOverAgenda", keeps: { motion: { maker: by } } };
    }
    return rest();
  },
};

// ---- the meeting -----------------------------------------------------------

export const MeetingCalled = {
  cast: () => ({ meeting: ASM }),
  play(api) {
    if (!api.may.includes("called")) return rest();
    return {
      keeps: { meeting: { date: Number(api.event.payload.date), invitedAt: null, openedAt: null } },
      // Motions sent before the call are checked against its date.
      cues: [{ cue: "motion.callMade", payload: {} }],
    };
  },
};

// A motion sent before the call is late if the call put the meeting less than 28 days ahead.
export const MotionAtCall = {
  cast: ({ find }) => find("motion", (m) => m.state === "draft").map((m) => ({ motion: m.id, meeting: ASM })),
  async play(api) {
    const meeting = api.get("meeting", ASM);
    const motion = api.on.motion;
    if (api.now() > Number(meeting.date) - 28 * DAY) {
      await send(api, motion.maker, "motion-late", motion.id);
      return { outcome: "lateOnCall" };
    }
    return { outcome: "stillInTime" };
  },
};

export const Invitation = {
  cast: () => ({ meeting: ASM }),
  async play(api) {
    const standing = api.find("motion", (m) => m.state === "draft" && supportersOf(api, m).length >= 2);
    const drafts = api.find("motion", (m) => m.state === "draft");
    const doc = await document(api, "agenda", null, { motions: standing.map((m) => m.id) });
    await sendAll(api, "invitation", null, { agenda: doc.document });
    return {
      keeps: { meeting: { invitedAt: api.now(), agenda: doc.document } },
      cues: drafts.map((m) => ({ cue: "motion.invitationDue", payload: { motion: m.id } })),
    };
  },
};

export const Reminder = {
  cast: () => ({ meeting: ASM }),
  async play(api) {
    const meeting = api.get("meeting", ASM);
    for (const m of api.find("member", (x) => entitled(x, meeting))) {
      if (m.coming === "yes" || m.coming === "no") continue;
      if (api.get("proxy", m.id).state === "given" || api.get("proxy", m.id).state === "asleep") continue;
      await send(api, m.id, "reminder", null);
    }
    return { outcome: "reminded" };
  },
};

export const MotionAtInvitation = {
  cast: ({ event }) => ({ motion: event.payload.motion }),
  async play(api) {
    if (!api.may.includes("onAgenda")) return rest();
    const motion = api.on.motion;
    if (supportersOf(api, motion).length >= 2) return { outcome: "onAgenda" };
    await send(api, motion.maker, "motion-unsupported", motion.id ?? api.event.payload.motion);
    return { outcome: "leftOut" };
  },
};

export const MeetingOpens = {
  cast: () => ({ meeting: ASM }),
  play(api) {
    const meeting = api.get("meeting", ASM);
    const cues = [{ cue: "motion.opensNow", payload: {} }];
    if (meeting.state === "invited") return { outcome: "opensFirst", keeps: { meeting: { openedAt: api.now() } }, cues };
    if (meeting.state === "waiting") return { outcome: "opensSecond", keeps: { meeting: { openedAt: api.now() } }, cues };
    return rest();
  },
};

export const MotionAtOpening = {
  cast: ({ find }) => find("motion", (m) => m.state.startsWith("withdrawn/")).map((m) => ({ motion: m.id })),
};

// ---- votes -----------------------------------------------------------------

export const VoteOpens = {
  cast: ({ event }) => ({ motion: event.payload.motion, meeting: ASM }),
  async play(api) {
    if (api.may.length === 1 && api.may[0] === "else") return rest();
    // The chair puts one motion after another: no second vote opens while one is open.
    if (api.find("motion", (m) => m.state === "agenda/voting").length) return { outcome: "otherVoteOpen" };
    const q = quorum(api);
    if (q.ok) return { outcome: "voteOpens", keeps: { motion: { votes: {} } } };
    await hall(api, "no-quorum", api.event.payload.motion);
    return { outcome: "noQuorumAtOpen" };
  },
};

export const BallotCast = {
  cast: ({ event }) => ({ motion: event.payload.motion, member: event.payload.by }),
  async play(api) {
    const { by, choice } = api.event.payload;
    const forId = api.event.payload.for ?? by;
    if (api.may.length === 1 && api.may[0] === "refusedNoVote") {
      await hall(api, "ballot-refused", api.event.payload.motion, { by, for: forId });
      return rest();
    }
    const motion = api.on.motion;
    const meeting = api.get("meeting", ASM);
    const caster = api.on.member;
    const giverOk = entitled(api.get("member", forId), meeting);
    const proxy = forId === by || (api.get("proxy", forId).state === "given" && api.get("proxy", forId).to === by);
    const ok =
      caster.inRoom === true &&
      giverOk &&
      proxy &&
      motion.about !== forId &&
      !(motion.votes ?? {})[forId] &&
      VOTES.includes(choice);
    if (ok) return { outcome: "counted", keeps: { motion: { votes: { ...(motion.votes ?? {}), [forId]: choice } } } };
    await hall(api, "ballot-refused", api.event.payload.motion, { by, for: forId });
    return { outcome: "ballotRefused" };
  },
};

export const VoteCloses = {
  cast: ({ event }) => ({ motion: event.payload.motion, meeting: ASM }),
  async play(api) {
    if (!api.may.some((x) => ["passes", "fails", "noQuorumAtClose"].includes(x))) return rest();
    const motion = api.on.motion;
    const q = quorum(api);
    const id = api.event.payload.motion;
    if (!q.ok) {
      await hall(api, "no-quorum", id);
      return { outcome: "noQuorumAtClose" };
    }
    const t = tally(motion.votes);
    const passed = passes(t, motion.changesArticles);
    const data = { yes: t.yes, no: t.no, abstain: t.abstain, passed };
    await document(api, "result", id, data);
    await hall(api, "result", id, data);
    return { outcome: passed ? "passes" : "fails", keeps: { motion: { decidedAt: api.now() } } };
  },
};

export const MotionAtMeetingClose = {
  cast: ({ find }) => find("motion", (m) => m.state === "agenda/voting").map((m) => ({ motion: m.id })),
};

// ---- the close, the second meeting and the minutes ------------------------

export const MeetingCloses = {
  cast: () => ({ meeting: ASM, minutes: ASM }),
  async play(api) {
    const meeting = api.get("meeting", ASM);
    const first = meeting.state === "open/first";
    const second = meeting.state === "open/second";
    if (!first && !second) return rest();
    // The results of this meeting only: motions decided since it opened.
    const results = [];
    const decided = api.find("motion", (m) => (m.state === "passed" || m.state === "failed") && m.decidedAt >= meeting.openedAt);
    for (const m of decided) results.push({ motion: m.id, passed: m.state === "passed" });
    await document(api, "minutes", null, { results });
    await task(api, "sign-minutes", null, null, {}, `${api.event.id}:sign-minutes`);
    // Everybody leaves the room. Motions under a vote now are undecided too, so they count as left over.
    const everyone = api.find("member").map((m) => ({ storyline: "member", id: m.id, keeps: { inRoom: false } }));
    const left = api.find("motion", (m) => m.state === "agenda/waiting" || m.state === "agenda/voting").map((m) => m.id);
    const cues = [{ cue: "motion.closeVote", payload: {} }, { cue: "proxy.wakeNow", payload: {} }];
    if (second) {
      cues.splice(1, 0, { cue: "motion.lapseNow", payload: {} });
      return { outcome: "closeSecond", keeps: { minutes: { results } }, crowd: everyone, cues };
    }
    if (left.length) {
      await sendAll(api, "second-invitation", null, { motions: left });
      // The second meeting is exactly 14 days after the first was due to begin.
      const date = Number(meeting.date) + 14 * DAY;
      return {
        outcome: "closeFirstLeft",
        keeps: { minutes: { results }, meeting: { date } },
        crowd: everyone,
        cues,
      };
    }
    return { outcome: "closeFirstNone", keeps: { minutes: { results } }, crowd: everyone, cues };
  },
};

export const MotionAtLapse = {
  cast: ({ find }) => find("motion", (m) => m.state === "agenda/waiting").map((m) => ({ motion: m.id })),
};

export const MinutesCorrected = {
  cast: () => ({ minutes: ASM }),
  async play(api) {
    if (api.on.minutes.state !== "unsigned") return rest();
    // The corrected text is made into the minutes; the chair is asked to sign them again.
    await document(api, "minutes", null, { results: api.on.minutes.results ?? [], corrected: api.event.payload.text });
    await task(api, "sign-minutes", null, null, {}, `${api.event.id}:sign-minutes`);
    return { outcome: "remade" };
  },
};

export const MinutesSigned = {
  cast: () => ({ minutes: ASM }),
  async play(api) {
    if (api.on.minutes.state !== "unsigned") return rest();
    await sendAll(api, "minutes", null, { results: api.on.minutes.results ?? [] });
    return { outcome: "signed", cues: [{ cue: "motion.taskNow", payload: {} }] };
  },
};

export const MinutesReask = {
  cast: () => ({ minutes: ASM }),
  async play(api) {
    await task(api, "sign-minutes", null, null, {}, `${api.event.id}:sign-minutes`);
    return {};
  },
};

// ---- tasks -----------------------------------------------------------------

export const MotionTask = {
  cast: ({ find }) => find("motion", (m) => m.state === "passed").map((m) => ({ motion: m.id })),
  async play(api) {
    if (!api.may.includes("tasked")) return rest();
    const motion = api.on.motion;
    const responsible = motion.responsible;
    if (responsible && isMember(api.get("member", responsible))) {
      await send(api, responsible, "your-task", motion.id);
      return { outcome: "tasked" };
    }
    // Nobody to send it to: the office finds somebody, once.
    if (!motion.findSent) {
      await task(api, "find-responsible", null, motion.id, {}, `find:${motion.id}:taskNow`);
      return { outcome: "tasked", keeps: { motion: { findSent: true } } };
    }
    return { outcome: "tasked" };
  },
};

export const TaskOverdue = {
  cast: ({ event }) => ({ motion: event.payload.id }),
  async play(api) {
    const motion = api.on.motion;
    if (motion.responsible && isMember(api.get("member", motion.responsible))) {
      await send(api, motion.responsible, "task-overdue", motion.id);
    }
    return {};
  },
};

export const TaskDone = {
  cast: ({ event }) => ({ motion: event.payload.motion }),
};

export const MotionMakerLeft = {
  cast: ({ event, find }) =>
    find("motion", (m) => m.maker === event.payload.member).map((m) => ({ motion: m.id, meeting: ASM })),
  async play(api) {
    const motion = api.on.motion;
    const meeting = api.get("meeting", ASM);
    const id = motion.id;
    if (motion.state === "draft" && (meeting.state === "-" || meeting.state === "called")) {
      return { outcome: "withdrawnBeforeInvite" };
    }
    if (motion.state === "agenda/waiting" && (meeting.state === "invited" || meeting.state === "waiting")) {
      await sendAll(api, "motion-withdrawn", id);
      return { outcome: "withdrawnAfterInvite" };
    }
    if (motion.state === "agenda/waiting" && meeting.state.startsWith("open")) {
      await sendAll(api, "motion-withdrawn", id);
      return { outcome: "diesOpen" };
    }
    return rest();
  },
};

export const MotionResponsibleLeft = {
  cast: ({ event, find }) =>
    find("motion", (m) => m.responsible === event.payload.member).map((m) => ({ motion: m.id })),
  async play(api) {
    const motion = api.on.motion;
    const leaver = api.event.payload.member;
    const keeps = { motion: { responsible: null } };
    if (motion.state === "passed" || motion.state === "tasked") {
      await task(api, "find-responsible", null, motion.id, {}, `find:${motion.id}:${leaver}`);
      keeps.motion.findSent = true;
      return { outcome: "findSomebody", keeps };
    }
    return { outcome: "else", keeps };
  },
};

// ---- proxies that a departure ends ----------------------------------------

