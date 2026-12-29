// Builds stuck.json of both processes: running cases frozen at a moment, the question on each, and the key.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { iso, START } from "../harness/time.mjs";

const D = 864e5;
const H = 36e5;
const M = 6e4;
const when = (t) => iso(START + t);
const e = (at, type, payload) => ({ at, type, payload });
const lamp = [{ sku: "lamp-01", qty: 1, price: 80 }];
const ada = "ada@mail.example";
const known = [
  e(0, "customer.registered", { email: ada, name: "Ada Fenn", basket: null }),
  e(2 * H, "basket.changed", { basket: "b1", items: lamp }),
  e(2 * H + 5 * M, "customer.signedIn", { email: ada, basket: "b1" }),
  e(2 * H + 10 * M, "basket.order", { basket: "b1", email: ada }),
];
const T = 2 * H + 10 * M;
const links = { [ada]: [["30 minutes"]] };
const checkout = [
  {
    id: "1",
    about: "basket b1",
    until: 32 * H,
    scenario: {
      events: [
        e(0, "basket.changed", { basket: "b1", items: lamp }),
        e(10 * M, "basket.order", { basket: "b1", email: null }),
        e(15 * M, "customer.registered", { email: ada, name: "Ada Fenn", basket: "b1" }),
      ],
      plan: { links: { [ada]: [["26 hours"]] } },
    },
    question: "The customer clicks the newest link one hour from now. What happens then?",
    key: {
      stands:
        "Ada pressed Order and registered, but her address is not confirmed yet: she clicked the first link too late and got a new one. No goods are held and no money is asked for.",
      waits: `for Ada to click the new link; it is good until ${when(26 * H + 15 * M + D)}. (The basket itself is kept until ${when(10 * M + 3 * D)}; naming only one of the two dates is right.)`,
      next: "The address is confirmed and the order goes on by itself: the warehouse is asked to hold the goods, and if it can, the money is asked for.",
    },
  },
  {
    id: "2",
    about: "basket b1",
    until: 8 * H,
    scenario: {
      events: known,
      plan: {
        links,
        pays: { b1: [{ notices: [{ after: "1 hour", says: "rejected" }] }, { notices: [] }] },
      },
    },
    question:
      "The payment company now reports that the first request, p-b1-1, is confirmed after all. What happens then?",
    key: {
      stands:
        "The goods are held; the first payment request was rejected and a second one (p-b1-2) is open. There is no order yet.",
      waits: `for the payment company's word on the second request, until ${when(T + 4 * D)} (four days after the first request); then it is given up.`,
      next: "The money counts: the order is written, order-confirmed is sent, the courier is booked, and the second request is stopped.",
    },
  },
  {
    id: "3",
    about: "basket b1",
    until: 5 * D,
    scenario: {
      events: known,
      plan: { links, pays: { b1: [{ notices: [{ after: "2 minutes", says: "authorised" }] }] } },
    },
    question:
      "The money for p-b1-1 arrives tomorrow after all (the notice says confirmed), but the warehouse has no such lamp left. What happens then?",
    key: {
      stands:
        "Given up: no money came within four days of the request; the request was stopped, the goods were set free, and the customer got order-dropped.",
      waits:
        "nothing; the matter is over (only money that arrives late would still be dealt with).",
      next: "The warehouse is asked again, cannot hold the goods, so the money is sent back and the customer gets money-back. No order.",
    },
  },
  {
    id: "4",
    about: "the account of ada@mail.example",
    until: 9 * D,
    scenario: {
      events: [...known, e(6 * D, "customer.closeAccount", { email: ada })],
      plan: {
        links,
        pays: { b1: [{ notices: [{ after: "1 hour", says: "confirmed" }] }] },
        parcel: {
          b1: {
            notices: [
              { after: "1 day", says: "collected" },
              { after: "4 days", says: "delivered" },
            ],
          },
        },
      },
    },
    question: "Nothing more is heard from anybody. What happens next, and when?",
    key: {
      stands:
        "Ada asked to close the account; that is put off, since her order was delivered less than 14 days ago. The account still exists.",
      waits: `for the 14 days after the delivery to be over: ${when(T + H + 4 * D + 14 * D)}.`,
      next: `At ${when(T + H + 4 * D + 14 * D)} the account is erased and account-closed is sent.`,
    },
  },
];
const day = 40 * D;
const ids = Array.from({ length: 9 }, (_, i) => `m${i + 1}`);
const base = [
  ...ids.map((m, i) =>
    e(i * M, "member.joined", { member: m, name: `Member ${i + 1}`, email: `${m}@mail.example` }),
  ),
  ...ids.map((m, i) => e(H + i * M, "fee.paid", { member: m })),
  e(2 * H, "meeting.called", { meeting: "g1", date: START + day }),
  e(2 * D, "motion.sent", {
    motion: "t1",
    by: "m1",
    title: "Buy the old mill",
    text: "We buy it.",
    changesArticles: false,
    about: null,
    responsible: "m4",
  }),
  e(3 * D, "motion.supported", { motion: "t1", by: "m2" }),
  e(3 * D + H, "motion.supported", { motion: "t1", by: "m3" }),
];
const opened = [
  ...["m1", "m2", "m3", "m4"].map((m, i) => e(day - (10 - i) * M, "member.arrived", { member: m })),
  e(day, "meeting.opened", {}),
];
const assembly = [
  {
    id: "1",
    about: "motion t1",
    until: day - 3 * D,
    scenario: { events: [...base, e(day - 5 * D, "motion.withdrawn", { motion: "t1", by: "m1" })] },
    question:
      "Nobody does anything about it, and the chair opens the meeting. What becomes of the motion?",
    key: {
      stands:
        "It was on the agenda and invited for; its maker, m1, withdrew it after the invitation, and all members were told.",
      waits: `for a member who supported it (m2 or m3) to take it over, until the meeting opens (due ${when(day)}).`,
      next: "It is dead: it is not voted on, and it does not go to a second meeting.",
    },
  },
  {
    id: "2",
    about: "the vote of member m7",
    until: day - 4 * D,
    scenario: {
      events: [
        ...base,
        e(day - 10 * D, "proxy.given", { from: "m5", to: "m2" }),
        e(day - 10 * D + H, "proxy.given", { from: "m6", to: "m2" }),
        e(day - 9 * D, "proxy.given", { from: "m7", to: "m3" }),
        e(day - 8 * D, "proxy.given", { from: "m7", to: "m2" }),
      ],
    },
    question:
      "At the meeting m2 and m3 are in the room, and m7 stays at home. Who can cast the vote of m7? And if m7 comes for the first ten minutes and then goes home?",
    key: {
      stands:
        "m7 has given a proxy to m3, which stands. A later one to m2 was refused, because m2 holds two already.",
      waits: `for the meeting; m7 may give another proxy until 48 hours before it (${when(day - 2 * D)}) or take this one back until it opens.`,
      next: "m3 can (m2 cannot). If m7 has been there, nobody can for that day: only m7 while in the room.",
    },
  },
  {
    id: "3",
    about: "motion t1",
    until: day + 12 * M,
    scenario: {
      events: [
        ...base,
        ...opened.filter((x) => !["m3", "m4"].includes(x.payload.member)),
        e(day + 10 * M, "vote.opened", { motion: "t1" }),
      ],
    },
    question: "The chair closes the meeting now. What happens then?",
    key: {
      stands:
        "The meeting is open. The chair put t1 to the vote, but only 2 of 9 members with a vote were there, less than a third: no quorum, so no vote took place and the motion is not decided.",
      waits:
        "for the chair: they may put it to the vote again today when more people are there, or close the meeting.",
      next: `t1 goes to a second meeting on ${when(day + 14 * D)}; all members get second-invitation; the minutes are made and the chair gets the task to sign them.`,
    },
  },
  {
    id: "4",
    about: "the work that follows from motion t1",
    until: day + 15 * D,
    scenario: {
      events: [
        ...base,
        ...opened,
        e(day + 10 * M, "vote.opened", { motion: "t1" }),
        ...["m1", "m2", "m3"].map((m, i) =>
          e(day + (11 + i) * M, "ballot.cast", { motion: "t1", by: m, for: m, choice: "yes" }),
        ),
        e(day + 20 * M, "vote.closed", { motion: "t1" }),
        e(day + 30 * M, "meeting.closed", {}),
        e(day + 5 * D, "minutes.signed", {}),
      ],
    },
    question: "Nothing more is heard from anybody. What happens next, and when?",
    key: {
      stands:
        "The motion passed, the minutes are signed, and m4, who is responsible, got your-task and has not reported it done.",
      waits: `for m4 to report the task done, until ${when(day + 65 * D)} (60 days after the signing).`,
      next: `At ${when(day + 65 * D)} m4 gets task-overdue, once.`,
    },
  },
];
for (const [name, l] of Object.entries({ checkout, assembly }))
  writeFileSync(join(import.meta.dirname, name, "stuck.json"), `${JSON.stringify(l, null, 1)}\n`);
