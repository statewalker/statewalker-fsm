// scenes.mjs: the inside of each scene. Every export is one scene of play.json.
// A scene is whole or not at all: its moves, keeps and crowd are kept together.
// Each scene decides only among the outcomes its `may` allows (play.json says when).
// Other storylines are read only for counts and lookups (quorum, limits, addresses),
// and what they must change is listed in `crowd`.

const DAY = 864e5;
const ACTIVE = ["unpaid", "paid"];
const isActive = (x) => ACTIVE.includes(x?.state);
const hasVote = (x) => x?.state === "paid" && !x.noVote;
const meetingOf = (find) => find("assembly")[0]?.id;
const lastClosed = (find) => (find("assembly")[0]?.state === "second/closed" ? "second" : "first");
const SITTING = ["first/open", "second/open"];

// A message to one member: a mail if they have a mail address, else a letter from the office.
// The key names the act, so the same message for the same reason is never sent twice.
async function deliver(call, to, hasMail, kind, about, data = {}, scope = "") {
  const key = ["msg", kind, about ?? "", to, scope].join("|");
  if (hasMail) return call("mail.send", { to, kind, about: about ?? null, data }, key);
  return call("office.task", { kind: "letter", member: to, about: about ?? null, data: { kind, ...data } }, key);
}

// A message to a member read from the store; nothing to a member who is not active.
async function tell({ get, call }, to, kind, about, data, scope) {
  const m = get("member", to);
  if (!isActive(m)) return;
  return deliver(call, to, m.hasMail, kind, about, data, scope);
}

// The same message to every active member, except the one named.
async function toAll({ find, call }, kind, about, data, scope, except) {
  for (const m of find("member", (x) => ACTIVE.includes(x.state))) {
    if (m.id === except) continue;
    await deliver(call, m.id, m.hasMail, kind, about, data, scope);
  }
}

// Who has a vote in the room: members with a vote who are here, plus those whose proxy
// is held by somebody here (the giver not in the room today). A third of the voters is a quorum.
function roomCount(find) {
  const voters = new Set(find("member", (x) => hasVote(x)).map((x) => x.id));
  const where = new Map(find("presence").map((p) => [p.id, p.state]));
  const here = (id) => where.get(id) === "here";
  const today = (id) => where.get(id) === "here" || where.get(id) === "gone";
  const counted = new Set([...voters].filter((id) => here(id)));
  for (const p of find("proxy", (x) => x.state === "held"))
    if (voters.has(p.id) && !today(p.id) && here(p.to)) counted.add(p.id);
  return { total: voters.size, counted: counted.size, quorum: counted.size * 3 >= voters.size };
}

function tally(ballots = {}) {
  let yes = 0;
  let no = 0;
  let abstain = 0;
  for (const c of Object.values(ballots)) {
    if (c === "yes") yes++;
    else if (c === "no") no++;
    else if (c === "abstain") abstain++;
  }
  return { yes, no, abstain };
}

// Articles: at least three quarters of yes and no together are yes, and at least one.
// Other motions: more yes than no.
const passes = (t, articles) => (articles ? t.yes >= 1 && 4 * t.yes >= 3 * (t.yes + t.no) : t.yes > t.no);

function resultsOf(find, meeting) {
  return find("motion", (m) => m.decidedAt === meeting && ["passed", "failed"].includes(m.state)).map((m) => ({
    motion: m.id,
    passed: m.state === "passed"
  }));
}

// ---------------------------------------------------------------- members

export const MemberJoins = {
  cast({ event, find }) {
    return { member: event.payload.member, assembly: meetingOf(find) };
  },
  async play({ event, on, call, find }) {
    const p = event.payload;
    if (isActive(on.member)) return { outcome: "again" };
    const base = { name: p.name, hasMail: p.email != null, phoned: false };
    const a = on.assembly.state;
    if (a === "-" || a === "called") return { outcome: "joins", keeps: { member: { ...base, noVote: false } } };
    // Joined after the invitation: no vote at this assembly, and the invitation at once.
    const aid = on.assembly.id;
    if (["invited", "first/open", "first/closed"].includes(a)) {
      await deliver(call, p.member, p.email != null, "invitation", null, {}, `first|${aid}`);
    } else if (["second/invited", "second/open"].includes(a)) {
      const motions = find("motion", (m) => ["invited", "carried"].includes(m.state)).map((m) => m.id);
      await deliver(call, p.member, p.email != null, "second-invitation", null, { motions }, `second|${aid}`);
    }
    return { outcome: "joinsLate", keeps: { member: { ...base, noVote: true } } };
  }
};

export const MemberLeaves = {
  cast({ event }) {
    return { member: event.payload.member, presence: event.payload.member };
  },
  async play({ event, on, call, get, find }) {
    if (!isActive(on.member)) return { outcome: "again" };
    const id = event.payload.member;
    const aState = find("assembly")[0]?.state ?? "-";
    const open = SITTING.includes(aState);
    const crowd = [];
    // Their own motions are treated as withdrawn: silently before the invitation.
    for (const m of find("motion", (x) => x.maker === id)) {
      if (["sent", "backed"].includes(m.state)) {
        crowd.push({ move: "motion.pull", id: m.id });
      } else if (["invited", "carried", "voting"].includes(m.state)) {
        const dead = m.state === "voting" || open;
        crowd.push({ move: dead ? "motion.abandon" : "motion.withdraw", id: m.id });
        await toAll({ find, call }, "motion-withdrawn", m.id, {}, `left:${id}`, id);
      }
    }
    // Their responsible tasks are orphaned; the office finds somebody else.
    for (const t of find("task", (x) => x.responsible === id && ["waiting", "asked", "overdue"].includes(x.state))) {
      crowd.push({ move: "task.orphan", id: t.id });
      await call("office.task", { kind: "find-responsible", member: null, about: t.id, data: {} }, `find-responsible|${t.id}|${id}`);
    }
    // Their own proxy lapses.
    for (const p of find("proxy", (x) => x.id === id && x.state === "held"))
      crowd.push({ move: "proxy.void", id: p.id, keeps: { to: null } });
    // Proxies they hold are voided before the meeting opens; after that they stand (and count for nothing, since the holder has left the room).
    if (!open) {
      for (const p of find("proxy", (x) => x.to === id && x.state === "held")) {
        crowd.push({ move: "proxy.void", id: p.id, keeps: { to: null } });
        await tell({ get, call }, p.id, "proxy-void", null, { holder: id }, `holder:${id}`);
      }
    }
    const inRoom = ["here", "gone"].includes(on.presence.state);
    return { outcome: inRoom ? "leavesInRoom" : "leaves", crowd };
  }
};

export const FeePaid = {
  cast({ event }) {
    return { member: event.payload.member };
  }
};

export const MemberArrives = {
  cast({ event }) {
    return { presence: event.payload.member, member: event.payload.member };
  }
};

export const MemberWentHome = {
  cast({ event }) {
    return { presence: event.payload.member };
  }
};

export const AttendanceSaid = {
  cast({ event }) {
    return { answer: event.payload.member, member: event.payload.member };
  },
  play({ event, on }) {
    if (!isActive(on.member)) return { outcome: "notMember" };
    return { outcome: event.payload.coming ? "comes" : "staysAway" };
  }
};

export const MailReturned = {
  cast({ event }) {
    return { member: event.payload.member };
  },
  async play({ event, on, call }) {
    if (!isActive(on.member)) return { outcome: "notMember" };
    if (on.member.phoned) return { outcome: "already" };
    await call("office.task", { kind: "telephone", member: event.payload.member, about: null, data: {} }, `telephone|${event.payload.member}`);
    return { outcome: "telephones", keeps: { member: { phoned: true } } };
  }
};

// ---------------------------------------------------------------- the meeting

export const MeetingCalled = {
  cast({ event }) {
    return { assembly: event.payload.meeting };
  },
  play({ event, on }) {
    if (on.assembly.state !== "-") return { outcome: "again" };
    const date = event.payload.date;
    return { outcome: "calls", keeps: { assembly: { date, secondDate: date + 14 * DAY } } };
  }
};

export const MeetingOpened = {
  cast({ find }) {
    return { assembly: meetingOf(find) };
  },
  play({ on, find }) {
    const a = on.assembly.state;
    if (a !== "invited" && a !== "second/invited") return { outcome: "nothing" };
    // Motions withdrawn and not taken over by now are dead.
    const crowd = find("motion", (m) => m.state === "withdrawn").map((m) => ({ move: "motion.lapse", id: m.id }));
    return { outcome: a === "invited" ? "opensFirst" : "opensSecond", crowd };
  }
};

export const MeetingClosed = {
  cast({ find }) {
    const a = find("assembly")[0];
    const st = a?.state;
    return {
      assembly: a?.id,
      minutes: st === "first/open" ? "first" : st === "second/open" ? "second" : undefined
    };
  },
  async play({ on, call, find }) {
    const a = on.assembly;
    if (!SITTING.includes(a.state)) return { outcome: "notOpen" };
    const meeting = a.state === "first/open" ? "first" : "second";
    // Everybody leaves the room.
    const crowd = find("presence", (p) => p.state === "here" || p.state === "gone").map((p) => ({ move: "presence.reset", id: p.id }));
    await call("documents.make", { kind: "minutes", about: null, data: { results: resultsOf(find, meeting) } }, `minutes|${meeting}`);
    await call("office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign-minutes|${meeting}`);
    if (meeting === "second") {
      // What is not decided at the second meeting is dead.
      for (const m of find("motion", (x) => ["invited", "carried", "voting"].includes(x.state)))
        crowd.push({ move: "motion.abandon", id: m.id });
      return { outcome: "closesSecond", crowd };
    }
    // What is not decided at the first meeting goes on to the second, with its invitation at once.
    const undecided = find("motion", (m) => ["invited", "voting"].includes(m.state));
    for (const m of undecided) crowd.push({ move: "motion.carry", id: m.id });
    if (undecided.length === 0) return { outcome: "closesFirstAlone", crowd };
    await toAll({ find, call }, "second-invitation", null, { motions: undecided.map((m) => m.id) }, `second|${a.id}`);
    return { outcome: "closesFirstCarry", crowd };
  }
};

export const MinutesCorrected = {
  cast({ find }) {
    return { minutes: lastClosed(find) };
  },
  async play({ event, on, call, find }) {
    if (on.minutes.state !== "drawn") return {};
    const id = on.minutes.id;
    await call("documents.make", { kind: "minutes", about: null, data: { results: resultsOf(find, id), correction: event.payload.text } }, `minutes|${id}|corr|${event.id}`);
    await call("office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign-minutes|${id}|corr|${event.id}`);
    return { outcome: "remade" };
  }
};

export const MinutesSigned = {
  cast({ find }) {
    return { minutes: lastClosed(find) };
  },
  async play({ on, call, get, find }) {
    if (on.minutes.state !== "drawn") return {};
    const meeting = on.minutes.id;
    const tasks = find("task", (t) => t.state === "waiting" && t.meeting === meeting);
    for (const t of tasks) await tell({ get, call }, t.responsible, "your-task", t.id, {}, "your-task");
    await toAll({ find, call }, "minutes", null, {}, `minutes|${meeting}`);
    return { outcome: "signed", crowd: tasks.map((t) => ({ move: "task.ask", id: t.id })) };
  }
};

export const MinutesAsk = {
  cast({ event }) {
    return { minutes: event.payload.id };
  },
  async play({ event, on, call }) {
    await call("office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign-minutes|${on.minutes.id}|ask|${event.at}`);
    return { outcome: "askAgain" };
  }
};

export const Invitation = {
  cast({ event }) {
    return { assembly: event.payload.id };
  },
  async play({ on, call, get, find }) {
    const aid = on.assembly.id;
    const stand = find("motion", (m) => m.state === "backed");
    const drop = find("motion", (m) => m.state === "sent");
    for (const m of drop) await tell({ get, call }, m.maker, "motion-unsupported", m.id, {}, "invite");
    await call("documents.make", { kind: "agenda", about: null, data: { motions: stand.map((m) => m.id) } }, `agenda|${aid}|invite`);
    await toAll({ find, call }, "invitation", null, {}, `invite|${aid}`);
    return {
      outcome: "invites",
      crowd: [...stand.map((m) => ({ move: "motion.stand", id: m.id })), ...drop.map((m) => ({ move: "motion.drop", id: m.id }))]
    };
  }
};

export const Reminder = {
  cast({ event }) {
    return { assembly: event.payload.id };
  },
  async play({ on, call, get, find }) {
    const aid = on.assembly.id;
    for (const m of find("member", (x) => hasVote(x))) {
      if (get("answer", m.id).state !== "-") continue;
      if (get("proxy", m.id).state === "held") continue;
      await deliver(call, m.id, m.hasMail, "reminder", null, {}, `reminder|${aid}`);
    }
    return { outcome: "reminds" };
  }
};

// ---------------------------------------------------------------- answers

// (AttendanceSaid is above with the members.)

// ---------------------------------------------------------------- proxies

export const ProxyGiven = {
  cast({ event, find }) {
    return { proxy: event.payload.from, member: event.payload.from, assembly: meetingOf(find) };
  },
  async play({ event, on, call, get, find, now }) {
    const p = event.payload;
    const a = on.assembly;
    const g = p.from;
    const h = p.to;
    const acceptable = ["-", "called", "invited", "first/closed", "second/invited"].includes(a.state);
    // The 48 hours are counted from the meeting the proxy is for.
    const target = a.state === "first/closed" || a.state === "second/invited" ? a.secondDate : a.state === "-" ? undefined : a.date;
    const inTime = target === undefined || now() <= target - 2 * DAY;
    const holderOk = isActive(get("member", h)) && h !== g;
    const holds = find("proxy", (x) => x.to === h && x.state === "held" && x.id !== g).length;
    if (acceptable && isActive(on.member) && holderOk && inTime && holds < 2) {
      // Given again to the same holder: nothing changes, nothing is sent again.
      if (on.proxy.state === "held" && on.proxy.to === h) return { outcome: "accepted" };
      await deliver(call, g, on.member.hasMail, "proxy-accepted", null, { holder: h }, `accepted|${h}|${now()}`);
      return { outcome: "accepted", keeps: { proxy: { to: h } } };
    }
    if (isActive(on.member))
      await deliver(call, g, on.member.hasMail, "proxy-refused", null, { holder: h }, `refused|${h}|${JSON.stringify(p)}|${on.proxy.since ?? ""}`);
    return { outcome: "refused" };
  }
};

export const ProxyTakenBack = {
  cast({ event, find }) {
    return { proxy: event.payload.from, assembly: meetingOf(find) };
  },
  play({ on }) {
    if (on.proxy.state !== "held") return { outcome: "nothing" };
    if (["first/open", "second/open", "second/closed"].includes(on.assembly.state)) return { outcome: "tooLate" };
    return { outcome: "takenBack", keeps: { proxy: { to: null } } };
  }
};

// ---------------------------------------------------------------- votes

// Whether a ballot is proper: the caster is here; the vote is for themself, or for a
// member whose proxy they hold and who is away today; that member has a vote; the motion
// is not about them; they have not voted yet in this vote.
function properBallot(get, p, mo) {
  if (!["yes", "no", "abstain"].includes(p.choice)) return false;
  if (p.for === mo.about) return false;
  if ((mo.ballots ?? {})[p.for] !== undefined) return false;
  const voter = get("member", p.for);
  if (!hasVote(voter)) return false;
  if (p.for === p.by) return true;
  const proxy = get("proxy", p.for);
  const presence = get("presence", p.for);
  return proxy.state === "held" && proxy.to === p.by && !["here", "gone"].includes(presence.state);
}

export const VoteOpened = {
  cast({ event, find }) {
    return { motion: event.payload.motion, assembly: meetingOf(find) };
  },
  async play({ event, on, call, find }) {
    const mo = on.motion;
    const a = on.assembly;
    const open = SITTING.includes(a.state);
    if (!open || !["invited", "carried"].includes(mo.state)) return { outcome: "notOpen" };
    if (a.state === "second/open") return { outcome: "opens", keeps: { motion: { ballots: {} } } };
    if (roomCount(find).quorum) return { outcome: "opens", keeps: { motion: { ballots: {} } } };
    await call("hall.tell", { kind: "no-quorum", about: mo.id, data: {} }, `no-quorum|${mo.id}|open|${event.id}`);
    return { outcome: "noQuorum" };
  }
};

export const BallotCast = {
  cast({ event }) {
    return { motion: event.payload.motion, presence: event.payload.by };
  },
  async play({ event, on, call, get }) {
    const p = event.payload;
    const mo = on.motion;
    if (mo.state === "voting" && on.presence.state === "here" && properBallot(get, p, mo))
      return { outcome: "counted", keeps: { motion: { ballots: { ...(mo.ballots ?? {}), [p.for]: p.choice } } } };
    await call("hall.tell", { kind: "ballot-refused", about: p.motion, data: { by: p.by, for: p.for } }, `ballot-refused|${p.motion}|${event.id}`);
    return { outcome: "refused" };
  }
};

export const VoteClosed = {
  cast({ event, find }) {
    return { motion: event.payload.motion, assembly: meetingOf(find), task: event.payload.motion };
  },
  async play({ event, on, call, find }) {
    const mo = on.motion;
    const a = on.assembly;
    if (mo.state !== "voting" || !SITTING.includes(a.state)) return { outcome: "notOpen" };
    const meeting = a.state === "first/open" ? "first" : "second";
    if (meeting === "first" && !roomCount(find).quorum) {
      // The vote does not count; the motion is not decided; everybody may vote again.
      await call("hall.tell", { kind: "no-quorum", about: mo.id, data: {} }, `no-quorum|${mo.id}|close|${event.id}`);
      return { outcome: "noQuorum", keeps: { motion: { ballots: {} } } };
    }
    const t = tally(mo.ballots);
    const passed = passes(t, mo.changesArticles);
    const result = { ...t, passed };
    await call("documents.make", { kind: "result", about: mo.id, data: result }, `result|${mo.id}`);
    await call("hall.tell", { kind: "result", about: mo.id, data: result }, `result|${mo.id}`);
    const motion = { decidedAt: meeting, result };
    if (passed) return { outcome: "passes", keeps: { motion, task: { responsible: mo.responsible, meeting } } };
    return { outcome: "fails", keeps: { motion } };
  }
};

// ---------------------------------------------------------------- motions

export const MotionSent = {
  cast({ event, find }) {
    return { motion: event.payload.motion, assembly: meetingOf(find), member: event.payload.by };
  },
  async play({ event, on, may, call, now, get }) {
    const p = event.payload;
    const a = on.assembly;
    const timely = a.state === "-" || now() <= a.date - 28 * DAY;
    if (may.includes("sent") && timely) {
      return {
        outcome: "sent",
        keeps: {
          motion: {
            title: p.title,
            text: p.text,
            maker: p.by,
            supporters: [],
            responsible: p.responsible,
            changesArticles: !!p.changesArticles,
            about: p.about ?? null,
            ballots: {}
          }
        }
      };
    }
    if (may.includes("late")) {
      await tell({ get, call }, p.by, "motion-late", p.motion, {}, p.motion);
      return { outcome: "late" };
    }
    return { outcome: may.includes("notMember") ? "notMember" : "repeated" };
  }
};

export const MotionSupported = {
  cast({ event }) {
    return { motion: event.payload.motion, member: event.payload.by };
  },
  play({ event, on }) {
    const p = event.payload;
    const mo = on.motion;
    if (!isActive(on.member)) return { outcome: "notMember" };
    if (["-", "late", "dropped", "pulled", "passed", "failed", "dead"].includes(mo.state)) return { outcome: "closedMotion" };
    if (p.by === mo.maker) return { outcome: "makerOwn" };
    const supporters = [...new Set([...(mo.supporters ?? []), p.by])].filter((x) => x !== mo.maker);
    if (mo.state === "sent")
      return { outcome: supporters.length >= 2 ? "backs" : "supports", keeps: { motion: { supporters } } };
    return { outcome: "noted", keeps: { motion: { supporters } } };
  }
};

export const MotionChanged = {
  cast({ event, find }) {
    return { motion: event.payload.motion, assembly: meetingOf(find) };
  },
  async play({ event, on, call, get, find, now }) {
    const p = event.payload;
    const mo = on.motion;
    const a = on.assembly;
    if (p.by !== mo.maker) return { outcome: "notMaker" };
    if (["sent", "backed"].includes(mo.state)) return { outcome: "beforeInvite", keeps: { motion: { text: p.text } } };
    if (mo.state === "invited" && a.state === "invited" && now() <= a.date - 15 * DAY) {
      const stands = find("motion", (m) => m.state === "invited").map((m) => m.id);
      await call("documents.make", { kind: "agenda", about: null, data: { motions: stands } }, `agenda|${mo.id}|${p.text}`);
      await toAll({ find, call }, "agenda-changed", mo.id, {}, `changed:${p.text}`);
      return { outcome: "agendaChanged", keeps: { motion: { text: p.text } } };
    }
    if (["invited", "carried", "voting"].includes(mo.state)) {
      await tell({ get, call }, mo.maker, "change-too-late", mo.id, {}, `changed:${p.text}`);
      return { outcome: "tooLate" };
    }
    return { outcome: "nothing" };
  }
};

export const MotionWithdrawn = {
  cast({ event, find }) {
    return { motion: event.payload.motion, assembly: meetingOf(find) };
  },
  async play({ event, on, call, find }) {
    const p = event.payload;
    const mo = on.motion;
    const a = on.assembly;
    if (p.by !== mo.maker) return { outcome: "notMaker" };
    if (["sent", "backed"].includes(mo.state)) return { outcome: "pulledQuietly" };
    if (["invited", "carried"].includes(mo.state) && ["invited", "first/closed", "second/invited"].includes(a.state)) {
      await toAll({ find, call }, "motion-withdrawn", mo.id, {}, `since:${mo.since}`);
      return { outcome: "withdrawnAfterInvite" };
    }
    if (["invited", "carried", "voting"].includes(mo.state) && SITTING.includes(a.state)) return { outcome: "tooLate" };
    return { outcome: "nothing" };
  }
};

export const MotionTakenOver = {
  cast({ event, find }) {
    return { motion: event.payload.motion, member: event.payload.by, assembly: meetingOf(find) };
  },
  async play({ event, on, call, find }) {
    const taker = event.payload.by;
    const mo = on.motion;
    const ok =
      mo.state === "withdrawn" &&
      isActive(on.member) &&
      (mo.supporters ?? []).includes(taker) &&
      ["invited", "first/closed", "second/invited"].includes(on.assembly.state);
    if (!ok) return { outcome: "refused" };
    await toAll({ find, call }, "motion-stands", mo.id, {}, `since:${mo.since}`);
    return { outcome: "taken", keeps: { motion: { maker: taker, supporters: (mo.supporters ?? []).filter((x) => x !== taker) } } };
  }
};

export const TaskDone = {
  cast({ event }) {
    return { task: event.payload.motion };
  }
};

export const TaskOverdue = {
  cast({ event }) {
    return { task: event.payload.id };
  },
  async play({ on, get, call }) {
    await tell({ get, call }, on.task.responsible, "task-overdue", on.task.id, {}, "once");
    return { outcome: "overdue" };
  }
};
