// Writes down what was said, and nothing more. A thing reported again leaves the facts as they are.
import { change, listen } from "../../lib/facts.ts";
import { DAY, secondDate } from "../../lib/house.ts";
import { read } from "../../lib/send.ts";

const member = (ctx, id, to) => change(ctx, "said-members", id, (old) => to(old ?? {}));
const add = (list = [], item) => (list.some((x) => x.n === item.n) ? list : [...list, item]);

async function room(ctx, id, isIn, n) {
  await member(ctx, id, (m) => {
    if (m.left || (m.room?.at(-1)?.[1] ?? false) === isIn) return undefined;
    return { ...m, room: [...(m.room ?? []), [n, isIn]] };
  });
}

async function closeVotes(ctx, n, motion, more) {
  const votes = await read(ctx, "said-votes");
  for (const id of Object.keys(votes))
    if (!motion || votes[id].motion === motion)
      await change(ctx, "said-votes", id, (old) => (old.close || old.open > n ? undefined : { ...old, close: n, ...more }));
}

const openSession = (sessions) => Object.keys(sessions).find((i) => !sessions[i].close);

async function note(ctx, { type, payload: p, at }, n) {
  switch (type) {
    case "member.joined":
      return member(ctx, p.member, (m) => (m.joined || m.left ? undefined : { ...m, name: p.name, email: p.email, joined: n, joinedAt: at }));
    case "member.left":
      return member(ctx, p.member, (m) => ({ ...m, left: m.left ?? n }));
    case "fee.paid":
      return member(ctx, p.member, (m) => ({ ...m, fee: m.fee ?? n }));
    case "mail.returned":
      return member(ctx, p.member, (m) => ({ ...m, returned: m.returned ?? n }));
    case "attendance.said":
      return member(ctx, p.member, (m) => ({ ...m, coming: !!p.coming }));
    case "member.arrived":
      return room(ctx, p.member, true, n);
    case "member.wentHome":
      return room(ctx, p.member, false, n);
    case "meeting.called":
      return change(ctx, "said-meeting", "g", (old) => old ?? { meeting: p.meeting, date: p.date });
    case "meeting.opened": {
      const date = (await read(ctx, "said-meeting")).g?.date;
      const sessions = await read(ctx, "said-sessions");
      const i = Object.keys(sessions).length + 1;
      if (date === undefined || openSession(sessions) || i > 2) return;
      // the second meeting can not be opened before its day: that is the first opening, reported again
      if (at < (i === 1 ? date : secondDate(date)) - DAY) return;
      return change(ctx, "said-sessions", String(i), (old) => old ?? { open: n });
    }
    case "meeting.closed": {
      const sessions = await read(ctx, "said-sessions");
      const i = openSession(sessions) ?? Object.keys(sessions).find((k) => sessions[k].close === n);
      if (!i) return;
      await closeVotes(ctx, n, undefined, { byMeeting: true });
      for (const id of Object.keys(await read(ctx, "said-members"))) await room(ctx, id, false, n);
      return change(ctx, "said-sessions", i, (old) => ({ ...old, close: old.close ?? n }));
    }
    case "motion.sent": {
      const { motion, ...m } = p;
      return change(ctx, "said-motions", motion, (old) => (old?.sent ? undefined : { ...old, ...m, sent: n, at, matters: old?.matters ?? [] }));
    }
    case "motion.supported":
    case "motion.changed":
    case "motion.withdrawn":
    case "motion.takenOver":
      return change(ctx, "said-motions", p.motion, (old) => {
        const kind = type.slice("motion.".length);
        // the same new text from the same hand is the same change, reported again
        if (kind === "changed" && old?.matters?.some((x) => x.n !== n && x.type === kind && x.by === p.by && x.text === p.text)) return undefined;
        return { ...old, matters: add(old?.matters, { n, at, type: kind, by: p.by, text: p.text }) };
      });
    case "proxy.given":
      return change(ctx, "said-proxies", p.from, (old) => ({ matters: add(old?.matters, { n, at, type: "given", to: p.to }) }));
    case "proxy.takenBack":
      return change(ctx, "said-proxies", p.from, (old) => ({ matters: add(old?.matters, { n, at, type: "back" }) }));
    case "vote.opened": {
      const session = openSession(await read(ctx, "said-sessions")) ?? null;
      return change(ctx, "said-votes", `v${n}`, (old) => old ?? { motion: p.motion, open: n, session });
    }
    case "vote.closed":
      return closeVotes(ctx, n, p.motion);
    case "ballot.cast":
      return change(ctx, "said-ballots", `b${n}`, (old) => old ?? { n, motion: p.motion, by: p.by, for: p.for, choice: p.choice });
    case "minutes.corrected":
    case "minutes.signed": {
      const sessions = await read(ctx, "said-sessions");
      const i = Object.keys(sessions).filter((k) => sessions[k].close).at(-1);
      if (!i) return;
      return change(ctx, "said-minutes", i, (old) => {
        if (old?.signed) return undefined; // once signed, they are fixed
        if (type === "minutes.signed") return { ...old, signed: { n, at } };
        if (old?.corrections?.some((c) => c.text === p.text)) return undefined;
        return { ...old, corrections: add(old?.corrections, { n, text: p.text }) };
      });
    }
    case "task.done":
      return change(ctx, "said-tasks", p.motion, (old) => old ?? { done: n });
  }
}

function children({ type, payload: p }, n) {
  switch (type) {
    case "member.joined":
      return ["Member", "Phone", "Proxy"].map((kind) => [kind, { member: p.member }]);
    case "meeting.called":
      return [["Meeting", { meeting: p.meeting }]];
    case "motion.sent":
      return [["Motion", { motion: p.motion }], ["Task", { motion: p.motion }]];
    case "vote.opened":
      return [["Vote", { motion: p.motion, vote: `v${n}` }]];
    case "ballot.cast":
      return [["Ballot", { ballot: `b${n}` }]];
    case "meeting.closed":
      return [["Minutes", { closing: String(n) }]];
    default:
      return [];
  }
}

export async function Serve(ctx) {
  await listen(ctx, (e, n) => note(ctx, e, n), children);
}
