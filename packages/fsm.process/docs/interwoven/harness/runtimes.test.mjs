// The three runtimes the reference does not use, on a toy: a loan is asked, Vera is reminded, and answers.
import assert from "node:assert/strict";
import { check } from "./check.mjs";
import { playCase } from "./host.mjs";
import { facts, scripts } from "./runtimes.mjs";
import { stage } from "./stage.mjs";

export const play = () => ({ "mail.send": () => ({ ok: true }) });
const D = 864e5;
const day = (n) => n * D;
const mail = (call, kind, loan) => call("mail.send", { kind, loan }, `${kind}:${loan}`);
const B = {
  scripts: {
    async loan(event, step, env) {
      const { loan } = event.payload;
      await step.do("ask", () => mail(env.call, "ask", loan));
      for (let i = 1; ; i++) {
        const a = await step.waitForEvent("answer", { type: "loan.allowed", timeout: "2 days" });
        if (a) break;
        await step.do("remind", () => mail(env.call, `remind${i}`, loan));
      }
      await step.do("lend", () => mail(env.call, "lent", loan));
    },
  },
  route: (e) => [{ script: "loan", id: e.payload.loan, start: e.type === "loan.asked" }],
};
const has = (facts_, type, loan) => facts_.find((f) => f.type === type && f.payload.loan === loan);
const Dd = {
  rules: [
    (all) =>
      all
        .filter((f) => f.type === "loan.asked")
        .map((f) => ({
          id: `ask:${f.payload.loan}`,
          call: "mail.send",
          input: { kind: "ask", loan: f.payload.loan },
        })),
    (all) =>
      all
        .filter((f) => f.type === "loan.asked" && !has(all, "loan.allowed", f.payload.loan))
        .flatMap((f) =>
          [1, 2, 3, 4].map((i) => ({
            id: `remind${i}:${f.payload.loan}`,
            at: f.at + i * 2 * D,
            call: "mail.send",
            input: { kind: `remind${i}`, loan: f.payload.loan },
          })),
        ),
    (all) =>
      all
        .filter((f) => f.type === "loan.allowed" && has(all, "loan.asked", f.payload.loan))
        .map((f) => ({
          id: `lend:${f.payload.loan}`,
          call: "mail.send",
          input: { kind: "lent", loan: f.payload.loan },
        })),
  ],
};
export const P = {
  roles: [{ id: "vera", kind: "person", goal: "g", behaviour: "b" }],
  storylines: {
    loan: {
      about: "a loan",
      key: "id",
      states: { "open/asked": "asked", out: "out" },
      rests: ["out"],
      keeps: { n: "number: reminders" },
      moves: { ask: { from: ["-"], to: "open/asked" }, allow: { from: ["open"], to: "out" } },
      clocks: [{ in: ["open"], after: "2 days", every: "2 days", cue: "loan.silent" }],
    },
  },
  scenes: {
    Asked: {
      cue: "loan.asked",
      on: ["loan"],
      says: "s",
      goal: "g",
      acceptance: [{ says: "a" }],
      outcomes: [
        { event: "asked", says: "s", when: { loan: "-" }, moves: ["loan.ask"] },
        { event: "again", says: "s", when: { loan: ["open", "out"] } },
      ],
    },
    Silent: {
      cue: "loan.silent",
      on: ["loan"],
      says: "s",
      goal: "g",
      acceptance: [{ says: "a" }],
      outcomes: [{ event: "reminded", says: "s", when: { loan: "open" } }],
    },
    Allowed: {
      cue: "loan.allowed",
      on: ["loan"],
      says: "s",
      goal: "g",
      acceptance: [{ says: "a" }],
      outcomes: [
        { event: "lent", says: "s", when: { loan: "open" }, moves: ["loan.allow"] },
        { event: "again", says: "s", when: { loan: ["-", "out"] } },
      ],
    },
  },
};
const cast = ({ event }) => ({ loan: event.payload.loan ?? event.payload.id });
export const C = {
  Asked: {
    cast,
    play: async ({ on, call }) => {
      if (on.loan.state !== "-") return {};
      await mail(call, "ask", on.loan.id);
      return { outcome: "asked", keeps: { loan: { n: 0 } } };
    },
  },
  Silent: {
    cast,
    play: async ({ on, call }) => {
      await mail(call, `remind${on.loan.n + 1}`, on.loan.id);
      return { keeps: { loan: { n: on.loan.n + 1 } } };
    },
  },
  Allowed: {
    cast,
    play: async ({ on, may, call }) => {
      if (may.includes("lent")) await mail(call, "lent", on.loan.id);
      return {};
    },
  },
};
export const events = [
  { at: 0, type: "loan.asked", payload: { loan: "x" } },
  { at: 1000, type: "loan.asked", payload: { loan: "y" } },
  { at: day(1), type: "loan.allowed", payload: { loan: "y" } },
  { at: day(5), type: "loan.allowed", payload: { loan: "x" } },
  { at: day(5) + 1000, type: "loan.allowed", payload: { loan: "x" } },
];
const want = ["ask x 0", "ask y 0", "lent y 1", "remind1 x 2", "remind2 x 4", "lent x 5"];
for (const [name, rt] of Object.entries({
  scripts: scripts(B),
  facts: facts(Dd),
  stage: stage(C, P),
}))
  for (const faults of [
    [],
    ...[1, 2, 3, 4, 5, 6].flatMap((nth) =>
      ["stop", "lost", "busy"].map((p) => [{ op: "mail.send", nth, play: p }]),
    ),
  ]) {
    const seen = await playCase({ play, scenario: { events, faults }, runtime: rt });
    const got = seen.records.map(
      (r) =>
        `${r.input.kind} ${r.input.loan} ${Math.floor((r.at - Date.parse("2027-03-01T09:00:00Z")) / D)}`,
    );
    assert.deepEqual(got.sort(), [...want].sort(), `${name} ${JSON.stringify(faults)}`);
    assert.deepEqual(seen.problems, [], name);
  }
const ev = ["loan.asked", "loan.allowed"];
assert.deepEqual(check(P, ev, C).problems, []);
const holed = structuredClone(P);
holed.scenes.Allowed.outcomes[1].when.loan = ["-"];
assert.match(check(holed, ev, C).problems.join(), /no outcome when loan is out/);
console.log("runtimes: ok");
