// Cases for the checkout, made from a seed: several baskets of one or two people, each with a course of its own, mixed.

import { random } from "../../harness/random.mjs";
import { ms } from "../../harness/time.mjs";

const M = 6e4;
const H = 36e5;
const D = 864e5;
const N = (says, after) => ({ says, after });
/** How the money of one basket goes: name → the requests' notices. */
const PAYS = {
  plain: (r) => [{ notices: [N("authorised", r.int(1, 4) * M), N("confirmed", r.int(6, 90) * M)] }],
  twice: (r) => {
    const t = r.int(6, 90) * M;
    return [{ notices: [N("confirmed", t), N("confirmed", t + r.int(1, 300) * M)] }];
  },
  disorder: (r) => {
    const t = r.int(6, 90) * M;
    return [
      {
        notices: [
          N("confirmed", t),
          N("authorised", t + 7 * M),
          N("rejected", t + r.int(9, 400) * M),
        ],
      },
    ];
  },
  secondTry: (r) => [
    { notices: [N("rejected", r.int(3, 60) * M)] },
    { notices: [N("confirmed", r.int(5, 60) * M)] },
  ],
  rejectedTwiceSaid: (r) => {
    const t = r.int(3, 60) * M;
    return [
      { notices: [N("rejected", t), N("rejected", t + 11 * M)] },
      { notices: [N("confirmed", r.int(40, 90) * M)] },
    ];
  },
  threeTimesNo: (r) => [1, 2, 3].map(() => ({ notices: [N("rejected", r.int(3, 200) * M)] })),
  oldOneAfterAll: (r) => [
    { notices: [N("rejected", 10 * M), N("confirmed", 45 * M)], slow: true },
    { notices: r.chance(0.5) ? [N("confirmed", r.int(50, 200) * M)] : [], slow: r.chance(0.5) },
  ],
  bothPaid: (r) => [
    { notices: [N("rejected", 10 * M), N("confirmed", 4 * H)], slow: true },
    { notices: [N("confirmed", r.int(20, 100) * M)] },
  ],
  silence: () => [{ notices: [N("authorised", 3 * M)] }],
  silentAfterNo: (r) => [{ notices: [N("rejected", r.int(5, 40) * H)] }, { notices: [] }],
  lateMoney: (r) => [{ notices: [N("confirmed", 4 * D + r.int(5, 60) * H)], slow: true }],
  lateNotice: (r) => {
    const t = 4 * D + r.int(3, 40) * H;
    return [{ notices: [N("confirmed", t)], real: 4 * D - r.int(1, 20) * H }];
  },
  threeNoThenMoney: (r) => [
    { notices: [N("rejected", 5 * M), N("confirmed", 2 * D + r.int(1, 20) * H)], slow: true },
    { notices: [N("rejected", 5 * M)] },
    { notices: [N("rejected", 5 * M)] },
  ],
};
const PARCEL = {
  plain: (r) => [N("collected", r.int(20, 30) * H), N("delivered", r.int(50, 90) * H)],
  twice: () => [
    N("collected", 20 * H),
    N("collected", 26 * H),
    N("delivered", 60 * H),
    N("delivered", 61 * H),
  ],
  disorder: () => [N("delivered", 60 * H), N("collected", 63 * H)],
  undeliverable: () => [
    N("collected", 22 * H),
    N("undeliverable", 70 * H),
    N("undeliverable", 74 * H),
    N("returned", 120 * H),
  ],
  back: (r) => [
    N("collected", 22 * H),
    N("delivered", 60 * H),
    N("returned", 60 * H + r.int(2, 13) * D),
  ],
  backLate: (r) => [
    N("collected", 22 * H),
    N("delivered", 60 * H),
    N("returned", 60 * H + r.int(15, 25) * D),
    N("returned", 60 * H + 26 * D),
  ],
  backBeforeWeHear: () => [N("collected", 22 * H), N("returned", 90 * H), N("delivered", 95 * H)],
};
const late = ["lateMoney", "lateNotice", "threeNoThenMoney"];

export function generate(seed) {
  const r = random(seed);
  const events = [];
  const plan = { links: {}, stock: {}, pays: {}, parcel: {} };
  const tags = [];
  let clock = 0;
  const e = (at, type, payload) => events.push({ at, type, payload });
  const names = r.mix(["ada", "bo", "cleo", "dmitri"]);
  const people = names.slice(0, r.int(1, 2));
  let n = 0;
  for (const who of people) {
    const email = `${who}@mail.example`;
    clock += r.int(3, 200) * M;
    let t = clock;
    const known = { at: undefined };
    const baskets = r.int(1, 3);
    let closing;
    let ends = 0;
    for (let i = 0; i < baskets; i++) {
      const b = `b${++n}`;
      const lamps = [
        {
          sku: `lamp-${String(r.int(1, 30)).padStart(2, "0")}`,
          qty: r.int(1, 3),
          price: r.int(2, 40) * 10,
        },
      ];
      if (r.chance(0.4))
        lamps.push({ sku: `shade-${r.int(10, 40)}`, qty: 1, price: r.int(1, 9) * 5 });
      e(t, "basket.changed", { basket: b, items: lamps.slice(0, 1) });
      if (lamps[1]) e(t + 4 * M, "basket.changed", { basket: b, items: lamps });
      let pressed = t + r.int(6, 50) * M;
      let begins; // about when the goods are asked for
      if (!known.at) {
        const how = r.pick(["pressFirst", "registerFirst", "clickLate", "twoLinks", "tooLate"]);
        tags.push(how);
        const reg = how === "registerFirst" ? pressed - 1 * M : pressed + r.int(2, 30) * M;
        e(pressed, "basket.order", { basket: b, email: null });
        if (r.chance(0.3)) e(pressed + 1 * M, "basket.order", { basket: b, email: null });
        e(reg, "customer.registered", { email, name: who, basket: b });
        const click = r.int(35, 600) * M;
        if (how === "clickLate") {
          plan.links[email] = [
            [25 * H + click / 10, 25 * H + click / 10 + 2 * M],
            [r.int(5, 100) * M],
          ];
          begins = reg + 27 * H;
        } else if (how === "twoLinks") {
          e(reg + 20 * M, "customer.registered", { email, name: who, basket: b });
          plan.links[email] = [[25 * M + click], [click + 40 * M, click + 50 * M]];
          begins = reg + click + 61 * M;
        } else if (how === "tooLate") {
          plan.links[email] = [[3 * D + r.int(3, 20) * H], [30 * M]];
          begins = undefined;
        } else {
          plan.links[email] = [[click, click + r.int(1, 90) * M]];
          begins = reg + click;
        }
        known.at = (begins ?? reg + 4 * D) + 2 * H;
        if (r.chance(0.25))
          e(known.at + 3 * H, "customer.registered", { email, name: who, basket: null });
      } else {
        pressed = Math.max(pressed, known.at + r.int(10, 400) * M);
        if (pressed > t + 2 * D)
          e(pressed - 5 * M, "basket.changed", {
            basket: b,
            items: [...lamps, { sku: "bulb-01", qty: 2, price: 5 }],
          });
        if (r.chance(0.5)) {
          e(pressed, "basket.order", { basket: b, email: null });
          e(pressed + r.int(2, 20) * M, "customer.signedIn", { email, basket: b });
          begins = pressed + 21 * M;
        } else {
          e(pressed - 2 * M, "customer.signedIn", { email, basket: b });
          e(pressed, "basket.order", { basket: b, email });
          if (r.chance(0.3)) e(pressed + 1 * M, "basket.order", { basket: b, email });
          begins = pressed;
        }
      }
      t += r.int(20, 3000) * M;
      if (begins === undefined) continue;
      const short = r.chance(0.2);
      if (short) {
        plan.stock[b] = [[lamps[0].sku]];
        tags.push("short");
        if (r.chance(0.7)) {
          e(begins + 2 * H, "basket.changed", {
            basket: b,
            items: [{ sku: "lamp-77", qty: 1, price: 90 }],
          });
          e(begins + 2 * H + 5 * M, "basket.order", { basket: b, email });
          begins += 2 * H + 6 * M;
        } else {
          if (r.chance(0.5)) e(begins + 3 * H, "customer.cancelled", { basket: b });
          continue;
        }
      }
      if (r.chance(0.2)) e(begins + 1 * M + 30_000, "basket.changed", { basket: b, items: [] });
      const how = r.pick(Object.keys(PAYS));
      tags.push(how);
      plan.pays[b] = PAYS[how](r);
      if (how === "lateMoney" || how === "threeNoThenMoney") {
        const s = plan.stock[b] ?? [];
        plan.stock[b] = [...(s.length ? s : []), null, r.chance(0.5) ? [lamps[0].sku] : null];
      }
      const goes = r.pick(Object.keys(PARCEL));
      tags.push(goes);
      plan.parcel[b] = { notices: PARCEL[goes](r) };
      if (goes === "plain" && r.chance(0.4))
        plan.parcel[b].real = plan.parcel[b].notices[0].after - 3 * H;
      // changing one's mind
      const mind =
        r.chance(0.45) && !late.includes(how)
          ? r.pick(["soon", "beforeCollected", "whileCollected", "after"])
          : "";
      if (mind && !["silence", "silentAfterNo"].includes(how)) {
        tags.push(`cancel:${mind}`);
        const at = {
          soon: begins + r.int(2, 40) * M,
          beforeCollected: begins + 9 * H,
          whileCollected: begins + r.int(18, 24) * H,
          after: begins + 45 * H,
        }[mind];
        if (!(["undeliverable", "backBeforeWeHear"].includes(goes) && mind === "after")) {
          e(at, "customer.cancelled", { basket: b });
          if (r.chance(0.4)) e(at + 9 * M, "customer.cancelled", { basket: b });
          if (mind === "soon" && r.chance(0.6))
            plan.pays[b].forEach((p) => {
              p.slow = true;
            });
        }
      }
      ends = Math.max(ends, begins);
      if (late.includes(how) || how === "silentAfterNo") closing = false;
    }
    if (closing !== false && known.at && r.chance(0.5)) {
      const at = Math.max(known.at, ends) + r.pick([3 * H, 30 * H, 8 * D, 40 * D]);
      tags.push("closes");
      e(at, "customer.closeAccount", { email });
      if (r.chance(0.3)) e(at + 6 * M, "customer.closeAccount", { email });
      if (r.chance(0.3)) {
        const b = `b${++n}`;
        const again = at + r.int(1, 30) * H;
        // only a person who still has the account can be signed in: see `keep`
        events.push({
          at: again,
          type: "basket.changed",
          payload: { basket: b, items: [{ sku: "lamp-05", qty: 1, price: 60 }] },
          if: email,
        });
        events.push({
          at: again + 3 * M,
          type: "basket.order",
          payload: { basket: b, email },
          if: email,
        });
        plan.pays[b] = PAYS.plain(r);
        plan.parcel[b] = { notices: PARCEL.plain(r) };
      }
    }
  }
  return { id: `c${seed}`, tags, events: events.sort((a, b) => a.at - b.at), plan };
}
/** Leaves out what could not happen: somebody signed in whose account is not there (the reference says when it is). */
export function keep(scenario, seen) {
  const mails = seen.records.filter((r) => r.op === "accounts.erase");
  const start = Date.parse("2027-03-01T09:00:00Z");
  const events = scenario.events.filter((e) => {
    if (!e.if) return true;
    return !mails.some((m) => m.input.email === e.if && m.at <= start + e.at);
  });
  return { ...scenario, events: events.map(({ if: _, ...e }) => e) };
}
/** Trouble on the way: a call that is busy, whose answer is lost, or during which the machine stops. */
export function trouble(scenario, seen, seed) {
  const r = random(seed * 7919);
  const calls = {};
  const all = seen.records.map((x) => {
    calls[x.op] = (calls[x.op] ?? 0) + 1;
    return { op: x.op, nth: calls[x.op] };
  });
  const faults = r
    .mix(all)
    .slice(0, r.int(1, 3))
    .map((x) => ({ ...x, play: r.pick(["stop", "lost", "busy"]) }));
  return { ...scenario, id: `${scenario.id}-t`, tags: [...scenario.tags, "trouble"], faults };
}
export const EXTRA = [];
void ms;
