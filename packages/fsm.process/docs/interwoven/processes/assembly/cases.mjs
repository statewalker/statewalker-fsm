// Cases for the assembly, made from a seed. The day of the meeting is made step by step on what the reference knows by
// then (which motions stand, who holds a proxy), since a chair puts no dead motion to the vote.
import { random } from "../../harness/random.mjs";
import { START } from "../../harness/time.mjs";

const M = 6e4;
const H = 36e5;
const D = 864e5;

export function generate(seed, rules = {}) {
  const r = random(seed * 31 + 7);
  const events = [];
  const tags = [];
  const e = (at, type, payload) => events.push({ at, type, payload });
  const size = r.int(9, 13);
  const ids = Array.from({ length: size }, (_, i) => `m${i + 1}`);
  const date = r.int(38, 48) * D + 9 * H;
  ids.forEach((m, i) => {
    e(i * 4 * M, "member.joined", {
      member: m,
      name: `Member ${i + 1}`,
      email: r.chance(0.8) ? `${m}@mail.example` : null,
    });
    const pays = r.next();
    if (pays < 0.75) e(3 * H + i * 7 * M, "fee.paid", { member: m });
    else if (pays < 0.85) e(date - r.int(1, 15) * D - i * M, "fee.paid", { member: m });
    if (pays < 0.1) e(4 * H + i * 7 * M, "fee.paid", { member: m });
  });
  e(2 * H, "meeting.called", { meeting: "g1", date: START + date });
  const motions = [];
  const n = r.int(3, 5);
  for (let i = 1; i <= n; i++) {
    const t = `t${i}`;
    const by = r.pick(ids);
    const others = r.mix(ids.filter((x) => x !== by));
    const sent = r.chance(0.12)
      ? date - r.int(23, 27) * D
      : 6 * H + r.int(1, Math.max(2, Math.floor((date - 30 * D) / D))) * D + i * 13 * M;
    e(sent, "motion.sent", {
      motion: t,
      by,
      title: `Motion ${i}`,
      text: "First text.",
      changesArticles: r.chance(0.3),
      about: r.chance(0.3) ? others[5] : null,
      responsible: others[r.int(0, 6)],
    });
    const base = Math.min(sent + 2 * H, date - 22 * D);
    const helpers = others.slice(0, r.pick([1, 2, 2, 3, 3, 3]));
    helpers.forEach((h, k) => {
      e(base + (k + 1) * 25 * M, "motion.supported", { motion: t, by: h });
    });
    if (r.chance(0.2)) e(base + 5 * M, "motion.supported", { motion: t, by });
    if (r.chance(0.2)) e(base + 90 * M, "motion.supported", { motion: t, by: helpers[0] });
    if (r.chance(0.2)) e(base + 100 * M, "motion.changed", { motion: t, by, text: "Second text." });
    if (r.chance(0.08)) {
      e(base + 110 * M, "motion.withdrawn", { motion: t, by });
      tags.push("withdrawnBefore");
    }
    motions.push({ t, by, helpers });
  }
  // after the invitation
  const leaves = [];
  for (const { t, by, helpers } of motions) {
    if (r.chance(0.35))
      e(date - 20 * D + r.int(1, 100) * H, "motion.changed", {
        motion: t,
        by,
        text: "Third text.",
      });
    if (r.chance(0.2)) {
      e(date - r.int(3, 14) * D + 17 * M, "motion.changed", { motion: t, by, text: "Too late." });
      tags.push("changeTooLate");
    }
    if (r.chance(0.1))
      e(date - 19 * D + 33 * M, "motion.changed", { motion: t, by: helpers[0], text: "Not mine." });
    if (r.chance(0.35)) {
      const at = date - r.int(1, 13) * D + r.int(1, 9) * H;
      if (r.chance(0.2) && !leaves.includes(by)) {
        e(at, "member.left", { member: by });
        leaves.push(by);
        tags.push("makerLeaves");
      } else e(at, "motion.withdrawn", { motion: t, by });
      tags.push("withdrawnAfter");
      if (r.chance(0.25))
        e(at + 20 * M, "motion.takenOver", {
          motion: t,
          by: ids.find((x) => x !== by && !helpers.includes(x)),
        });
      if (r.chance(0.65)) {
        e(at + r.int(1, 10) * H, "motion.takenOver", { motion: t, by: r.pick(helpers) });
        tags.push("takenOver");
      }
    }
  }
  if (r.chance(0.5)) {
    const m = `m${size + 1}`;
    e(date - r.int(2, 20) * D + 41 * M, "member.joined", {
      member: m,
      name: "Newcomer",
      email: r.chance(0.8) ? `${m}@mail.example` : null,
    });
    e(date - 1 * D + 42 * M, "fee.paid", { member: m });
    tags.push("newcomer");
    ids.push(m);
  }
  for (const m of r.mix(ids).slice(0, 2)) {
    e(date - 20 * D + r.int(10, 50) * M, "mail.returned", { member: m });
    if (r.chance(0.5)) e(date - 6 * D, "mail.returned", { member: m });
  }
  ids.forEach((m, i) => {
    if (r.chance(0.5))
      e(date - r.int(8, 19) * D + i * 3 * M, "attendance.said", {
        member: m,
        coming: r.chance(0.6),
      });
    if (r.chance(0.15))
      e(date - r.int(1, 6) * D + i * 3 * M, "attendance.said", {
        member: m,
        coming: r.chance(0.5),
      });
  });
  const old = ids.slice(0, size);
  const [star, second] = r.mix(old);
  const givers = r.mix(old.filter((x) => x !== star && x !== second)).slice(0, r.int(3, 6));
  givers.forEach((g, i) => {
    const at = r.chance(0.12) ? date - r.int(3, 40) * H : date - r.int(3, 19) * D;
    e(at + i * 5 * M + 90_000, "proxy.given", { from: g, to: r.chance(0.7) ? star : second });
    if (r.chance(0.25)) {
      e(at + 7 * H + i * 5 * M, "proxy.given", { from: g, to: r.pick(old.filter((x) => x !== g)) });
      tags.push("twoProxies");
    }
    if (r.chance(0.15)) e(at + 20 * H + i * 5 * M, "proxy.takenBack", { from: g });
  });
  if (r.chance(0.3)) {
    const who = r.pick([star, second]);
    if (!leaves.includes(who)) {
      e(date - r.int(1, 9) * D + 3 * H + 11 * M, "member.left", { member: who });
      leaves.push(who);
      tags.push("holderLeaves");
    }
  }
  if (rules.letters)
    for (const m of old)
      if (r.chance(0.5)) {
        const at = r.chance(0.1) ? date - 30 * H : date - r.int(3, 19) * D;
        for (const { t } of motions)
          if (r.chance(0.7))
            e(at + r.int(1, 300) * M + Number(m.slice(1)) * 1000, "letter.vote", {
              member: m,
              motion: t,
              choice: r.pick(["yes", "yes", "no", "abstain"]),
            });
      }
  return { id: `a${seed}`, seed, date, ids, leaves, tags, events: tidy(events) };
}
/** Nothing comes from somebody who has left, and no two events at once. */
function tidy(events) {
  const left = {};
  const joined = {};
  const gave = {};
  const cast = new Set();
  const out = [];
  let last = -1;
  for (const x of [...events].sort((a, b) => a.at - b.at)) {
    const p = x.payload;
    const who = x.type === "member.left" ? undefined : (p.by ?? p.from ?? p.member);
    if (x.type === "member.joined") joined[p.member] = p;
    if (who && (left[who] !== undefined || !joined[who])) continue;
    if (x.type === "mail.returned" && !joined[who].email) continue;
    if (x.type === "proxy.given" && left[p.to] !== undefined) continue;
    // the very same thing said again is a report heard twice, not a second act (MEASURES.md, change 7)
    if (x.type === "vote.opened") cast.clear();
    if (x.type === "proxy.takenBack") delete gave[p.from];
    if (x.type === "proxy.given") {
      if (gave[p.from] === p.to) continue;
      gave[p.from] = p.to;
    }
    if (x.type === "ballot.cast") {
      const same = JSON.stringify(p);
      if (cast.has(same)) continue;
      cast.add(same);
    }
    if (x.type === "member.left") {
      if (left[p.member] !== undefined) continue;
      left[p.member] = x.at;
    }
    const at = Math.max(x.at, last + 40_000);
    last = at;
    out.push({ ...x, at });
  }
  return out;
}
export async function keep(c, _seen, run) {
  const r = random(c.seed * 101 + 3);
  const tags = [...c.tags];
  let events = c.events;
  const at = async (until) => {
    const seen = await run({ ...c, events, until: START + until });
    const db = seen.dump.database;
    return { ...seen, motions: db.motion ?? [], proxies: db.proxy ?? [], members: db.member };
  };
  const day = async (date, again) => {
    let s = await at(date + 4 * M);
    const live = s.motions.filter((t) => ["on"].includes(t.state));
    const present = s.members.filter((m) => !m.left);
    const held = Object.fromEntries(s.proxies.map((p) => [p.id, p.to]));
    const more = [];
    let t = date - 20 * M;
    const e = (type, payload, wait = 50_000) => {
      more.push({ at: t, type, payload });
      t += wait;
    };
    const holders = [...new Set(Object.values(held))];
    const crowd = r.mix(present.map((m) => m.id));
    const wantTo = again
      ? r.int(2, 6)
      : Math.max(2, Math.round(present.length * r.pick([0.2, 0.25, 0.3, 0.4, 0.5])));
    const come = [...new Set([...holders.filter(() => r.chance(0.7)), ...crowd])].slice(0, wantTo);
    const room = new Set();
    const arrive = (m) => {
      room.add(m);
      e("member.arrived", { member: m });
    };
    const early = come.filter(() => r.chance(0.8));
    early.forEach(arrive);
    t = Math.max(t, date + 5 * M);
    e("meeting.opened", {}, 3 * M);
    come.filter((m) => !early.includes(m)).forEach(arrive);
    const arrived = new Set(come);
    const vote = (m, first) => {
      const bias = r.pick([0.35, 0.5, 0.7, 0.8]);
      const choice = () => (r.chance(0.12) ? "abstain" : r.chance(bias) ? "yes" : "no");
      const ballot = (by, whose) =>
        e("ballot.cast", { motion: m, by, for: whose, choice: choice() });
      e("vote.opened", { motion: m });
      const list = [];
      for (const x of room) {
        if (r.chance(0.93)) list.push([x, x]);
        for (const [g, h] of Object.entries(held))
          if (h === x && (!arrived.has(g) || r.chance(0.6))) list.push([x, g]);
      }
      if (r.chance(0.3)) list.push(r.pick(list.length ? list : [[crowd[0], crowd[0]]]));
      if (r.chance(0.2)) list.push([crowd.at(-1), crowd.at(-1)]);
      if (r.chance(0.2) && room.size) list.push([[...room][0], crowd.at(-2)]);
      for (const [by, whose] of r.mix(list)) {
        ballot(by, whose);
        if (first && r.chance(0.05) && room.size > 2) {
          const x = r.pick([...room]);
          room.delete(x);
          tags.push("leavesDuringVote");
          e("member.wentHome", { member: x });
        }
      }
      if (r.chance(0.2)) {
        const x = crowd.find((y) => !arrived.has(y));
        if (x) {
          arrived.add(x);
          arrive(x);
          tags.push("arrivesDuringVote");
        }
      }
      t += 2 * M;
      e("vote.closed", { motion: m }, 3 * M);
    };
    for (const { id } of live) {
      if (r.chance(0.12)) continue; // the chair does not get to it
      if (r.chance(0.35) && room.size > 1) {
        for (const x of r.mix([...room]).slice(0, r.int(1, 2))) {
          room.delete(x);
          e("member.wentHome", { member: x });
        }
        tags.push("goesHome");
      }
      const unpaid = s.members.find((m) => !m.paid && !m.left);
      if (r.chance(0.12) && unpaid) e("fee.paid", { member: unpaid.id });
      vote(id, true);
    }
    events = [...events, ...more.splice(0)];
    // what found no quorum is tried again when more have come
    s = await at(t);
    const open = s.motions.filter(
      (x) =>
        x.state === "on" &&
        s.records.some((y) => y.input.kind === "no-quorum" && y.input.about === x.id),
    );
    if (open.length && !again) {
      tags.push("noQuorum");
      if (r.chance(0.5)) {
        t += 10 * M;
        for (const x of crowd.filter((y) => !room.has(y)).slice(0, 4)) {
          arrived.add(x);
          arrive(x);
        }
        for (const x of open) vote(x.id, false);
        tags.push("triedAgain");
      }
    }
    t += 10 * M;
    e("meeting.closed", {}, 10 * M);
    events = [...events, ...more];
    return t;
  };
  const after = (t, short) => {
    let x = t;
    if (r.chance(0.4)) {
      x += r.int(5, 40) * H;
      events.push({
        at: x,
        type: "minutes.corrected",
        payload: { text: "A name was wrong." },
      });
    }
    x += short ? r.int(10, 60) * H : r.pick([2 * D, 9 * D, 17 * D, 31 * D]) + 3 * H;
    events.push({ at: x, type: "minutes.signed", payload: {} });
    if (r.chance(0.3))
      events.push({
        at: x + 30 * M,
        type: r.pick(["minutes.signed", "minutes.corrected"]),
        payload: { text: "Once more." },
      });
    return x;
  };
  let t = await day(c.date, false);
  const closed = await at(t);
  const second = closed.records.some(
    (x) => x.input.kind === "second-invitation" || x.input.data?.kind === "second-invitation",
  );
  let signed = after(t, second);
  if (second) {
    tags.push("secondMeeting");
    const live = closed.motions.filter((x) => x.state === "on");
    const there = closed.members.filter((m) => !m.left).map((m) => m.id);
    for (const x of live)
      if (r.chance(0.2)) {
        events.push({
          at: t + 6 * D,
          type: "motion.withdrawn",
          payload: { motion: x.id, by: x.by },
        });
        const taker = x.supporters.find((y) => y !== x.by && there.includes(y));
        if (taker && r.chance(0.5))
          events.push({
            at: t + 6 * D + 5 * H,
            type: "motion.takenOver",
            payload: { motion: x.id, by: taker },
          });
      }
    if (r.chance(0.6))
      events.push({
        at: t + 5 * D,
        type: "proxy.given",
        payload: { from: there[0], to: there[1] },
      });
    if (r.chance(0.3))
      events.push({
        at: c.date + 13 * D,
        type: "proxy.given",
        payload: { from: there[2], to: there[3] },
      });
    if (r.chance(0.3))
      events.push({ at: t + 7 * D, type: "proxy.takenBack", payload: { from: there[4] } });
    events = tidy(events);
    t = await day(c.date + 14 * D, true);
    signed = after(t, false);
  }
  const end = await at(signed + 1 * M);
  for (const x of end.motions.filter((y) => y.state === "passed")) {
    const m = end.members.find((y) => y.id === x.responsible);
    const does = r.pick(["done", "late", "never", "leaves"]);
    if (m.left) tags.push("noResponsible");
    else if (does === "done")
      events.push({ at: signed + r.int(3, 50) * D, type: "task.done", payload: { motion: x.id } });
    else if (does === "late")
      events.push({ at: signed + 65 * D, type: "task.done", payload: { motion: x.id } });
    else if (does === "leaves")
      events.push({
        at: signed + r.int(3, 50) * D,
        type: "member.left",
        payload: { member: x.responsible },
      });
  }
  return { id: c.id, tags: [...new Set(tags)], events: tidy(events) };
}
export function trouble(scenario, seen, seed) {
  const r = random(seed * 7919);
  const calls = {};
  const all = seen.records.map((x) => {
    calls[x.op] = (calls[x.op] ?? 0) + 1;
    return { op: x.op, nth: calls[x.op] };
  });
  const faults = r
    .mix(all)
    .slice(0, r.int(1, 4))
    .map((x) => ({ ...x, play: r.pick(["stop", "lost", "busy"]) }));
  return { ...scenario, id: `${scenario.id}-t`, tags: [...scenario.tags, "trouble"], faults };
}
