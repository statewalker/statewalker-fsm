#!/usr/bin/env node
// build.mjs: the hidden truth. Each case is a script of dated events; from it come the plan of artefacts the writers
// turn into prose (plan.json) and the truth the scorer computes expected states from (cases.json).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const here = import.meta.dirname;
const P = JSON.parse(readFileSync(join(here, "people.json"), "utf8"));
const DAY = 86400_000;
export const d = (s) => Date.parse(`2027-${s}T00:00:00Z`);
let seed = 7;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const iso = (t) => new Date(t).toISOString().slice(0, 16);
/** "04-06" or "04-06 14:10" → ms; without a time, one in working hours */
const at = (s) => {
  const [day, time] = s.split(" ");
  if (time) return Date.parse(`2027-${day}T${time}:00Z`);
  return d(day) + (8 * 60 + Math.floor(rnd() * 560)) * 60_000;
};
const cases = [];
const plan = [];
const long = (s) => {
  const t = d(s.slice(0, 5));
  return new Date(t).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
};

function make(kind, id, set, about, script) {
  const c = { id, kind, set, ...about, events: [], deviations: [] };
  let ref = 0;
  /** ev(item, when, data, ...reports): what happened; each report is what it left behind */
  const ev = (item, when, data = {}, ...reports) => {
    const t = at(when);
    const e = { item, at: iso(t), ...data, reports: [] };
    for (const r of reports) e.reports.push(say(r, t));
    c.events.push(e);
    return e;
  };
  /** a mail (or other artefact) that reports nothing the scorer counts, or what an event hangs on it */
  const say = (r, t) => {
    const [when, from, to, gist, more = {}] = r;
    const x = when ? at(when) : t;
    const key = `${id}#${++ref}`;
    plan.push({ key, case: id, set, at: iso(x), kind: "mail", from, to, gist, ...more });
    return { key, at: iso(x) };
  };
  const note = (...r) => say(r, 0);
  const dev = (since, text) => c.deviations.push({ since: `2027-${since}`, text });
  script({ ev, note, dev });
  cases.push(c);
}
const onb = (id, set, o, script) => make("onboarding", id, set, { name: o.hire, ...o }, script);
const pur = (id, set, o, script) =>
  make(
    "purchase",
    id,
    set,
    { name: `${o.qty} ${o.item}`, total: Math.round(o.qty * o.price * 100) / 100, ...o },
    script,
  );

// ---- closed onboardings: what the reader rebuilds from ----
onb(
  "h-o1",
  "history",
  {
    hire: "Selwin Harcastle",
    role: "optics technician",
    manager: "maud",
    start: "02-01",
    laptop: "Linux",
    buddy: "fenno",
  },
  ({ ev, note }) => {
    ev("request", "01-07", {}, [
      "",
      "maud",
      "perrin",
      "Selwin Harcastle signed, starts Monday 1 February as optics technician; Linux laptop; Fenno will look after them",
      { attach: "request form" },
    ]);
    note(
      "01-07 15:10",
      "perrin",
      "joss, ilka, dario",
      "please get things ready for Selwin Harcastle, 1 Feb, Optics, Linux; signed contract attached for Dario",
      { attach: "signed contract" },
    );
    ev("facilities", "01-11", { desk: "2-08" }, [
      "",
      "ilka",
      "perrin",
      "desk 2-08 and badge done for Harcastle",
    ]);
    ev("payroll", "01-13", {}, ["", "dario", "perrin", "Harcastle's contract is in the system"]);
    ev("it", "01-15", { tag: "TI-4402" }, [
      "",
      "joss",
      "perrin",
      "selwin's linux box is here, sticker TI-4402, accounts live",
    ]);
    ev("emailWritten", "01-25", {}, [
      "",
      "perrin",
      "maud",
      "draft of the welcome mail to Selwin: 9:00, desk 2-08, ask for Fenno at reception, week plan; does this look right?",
    ]);
    ev("emailApproved", "01-26", {}, ["", "maud", "perrin", "lovely, send it"]);
    ev("emailSent", "01-27", {}, [
      "",
      "perrin",
      "Selwin Harcastle",
      "the welcome mail itself: Monday 1 February 9:00, desk 2-08, ask for Fenno Garrick, plan of the week",
    ]);
    ev("buddyMet", "02-01", {}, ["", "fenno", "maud", "Selwin arrived, coffee, tour, all fine"]);
    ev("survey", "02-05", { rating: 4 }, [
      "",
      "Selwin Harcastle",
      "perrin",
      "answer to the first-week survey: 4 of 5, nice people, more time with the interferometer please",
    ]);
  },
);
onb(
  "h-o2",
  "history",
  {
    hire: "Petra Vossbeck",
    role: "test engineer",
    manager: "brisa",
    start: "02-08",
    laptop: "Mac",
    buddy: "wim",
  },
  ({ ev, note }) => {
    note(
      "01-11",
      "brisa",
      "perrin",
      "new test engineer Petra Vossbeck coming! Mac please, Wim is buddy (forgets the start date)",
    );
    note(
      "01-12",
      "perrin",
      "brisa",
      "from when? you left the start date out, I can't pass it on like this",
    );
    ev("request", "01-13", {}, ["", "brisa", "perrin", "oops, 8 February"]);
    note(
      "01-13 16:00",
      "perrin",
      "joss, ilka, dario",
      "Petra Vossbeck, 8 Feb, Software, Mac; contract attached",
      { attach: "signed contract" },
    );
    ev("payroll", "01-15", {}, [
      "",
      "dario",
      "perrin",
      "Ms or Mr Vossbeck is registered as of 8 February",
    ]);
    ev("stockOut", "01-18", {}, [
      "",
      "joss",
      "brisa",
      "no macs left, linux now or wait for the next lot?",
      { cc: "perrin" },
    ]);
    ev("laptopChoice", "01-19", { choice: "wait" }, [
      "",
      "brisa",
      "joss",
      "Petra really needs the Mac, so wait",
    ]);
    ev("facilities", "01-22", { desk: "3-02" }, [
      "",
      "ilka",
      "perrin",
      "badge and desk 3-02 for Vossbeck",
    ]);
    note(
      "02-01",
      "perrin",
      "joss",
      "I tried to ring you twice about Petra's Mac, today should have been the last day really, is it coming?",
    );
    ev("it", "02-03", { tag: "TI-4419" }, [
      "",
      "joss",
      "perrin",
      "mac landed. TI-4419. accounts were done ages ago",
    ]);
    ev("emailWritten", "02-03 14:00", {}, [
      "",
      "perrin",
      "brisa",
      "welcome mail for Petra, short because we are late; ok?",
    ]);
    ev("emailApproved", "02-04 09:00", {}, ["", "brisa", "perrin", "ok!"]);
    ev("emailSent", "02-04 10:30", {}, [
      "",
      "perrin",
      "Petra Vossbeck",
      "the welcome mail: Monday 8 February 9:30, desk 3-02, ask for Wim Tarkett, week plan",
    ]);
    ev("buddyMet", "02-08", {}, [
      "02-09",
      "wim",
      "perrin",
      "met Petra yesterday, badge didn't open the lab door, sorted",
    ]);
    ev("survey", "02-12", { rating: 2 }, [
      "",
      "Petra Vossbeck",
      "perrin",
      "first-week survey: 2 of 5; laptop had no licences, nobody had a task ready for me",
    ]);
    ev("followUp", "02-16", {}, [
      "02-17",
      "perrin",
      "brisa",
      "had a long talk with Petra on the phone yesterday, licences are the thing, all calm now, I'm closing this one",
    ]);
  },
);
onb(
  "h-o3",
  "history",
  {
    hire: "Ansel Dubrowe",
    role: "assembly worker",
    manager: "renske",
    start: "02-15",
    laptop: "Linux",
    buddy: "stellan",
  },
  ({ ev, note }) => {
    ev("request", "01-19", {}, [
      "",
      "renske",
      "perrin",
      "Ansel Dubrowe, assembly, 15 February, Linux, Stellan as buddy. contract is signed",
      { attach: "request form" },
    ]);
    note(
      "01-20",
      "perrin",
      "joss, ilka, dario",
      "next one: Ansel Dubrowe, Production, 15 Feb, Linux. contract attached",
      { attach: "signed contract" },
    );
    ev("it", "01-22", { tag: "TI-4425" }, [
      "",
      "joss",
      "perrin",
      "dubrowe: TI-4425, linux, accounts ok",
    ]);
    ev("facilities", "01-25", { desk: "0-14" }, [
      "",
      "ilka",
      "perrin",
      "Dubrowe: desk 0-14, badge ready",
    ]);
    ev("cancelled", "01-28", {}, [
      "",
      "perrin",
      "joss, ilka, dario",
      "Ansel Dubrowe has rung me, they took another job and are not coming. please undo what you did, sorry for the work",
      { cc: "renske" },
    ]);
    note("01-29", "joss", "perrin", "laptop back on the shelf, accounts killed");
    note("01-29 11:20", "ilka", "perrin", "badge blocked, 0-14 free again");
  },
);
onb(
  "h-o4",
  "history",
  {
    hire: "Keziah Lomondry",
    role: "calibration technician",
    manager: "corwin",
    start: "03-01",
    laptop: "Linux",
    buddy: null,
  },
  ({ ev, note }) => {
    ev("request", "02-02", {}, [
      "",
      "corwin",
      "perrin",
      "Keziah Lomondry. calibration tech. 1 March. linux. no idea who shows them round",
    ]);
    note(
      "02-02 16:20",
      "perrin",
      "joss, ilka, dario",
      "Keziah Lomondry, Calibration Lab, 1 March, Linux",
    );
    ev("contractMissing", "02-03", {}, [
      "",
      "dario",
      "perrin",
      "there was no signed contract with your message about Keziah Lomondry, could you send it",
    ]);
    ev("contractFile", "02-04", {}, [
      "",
      "perrin",
      "dario",
      "sorry, here is Keziah's contract",
      { attach: "signed contract" },
    ]);
    ev("payroll", "02-05", {}, ["", "dario", "perrin", "thank you, registered"]);
    ev("it", "02-09", { tag: "TI-4431" }, ["", "joss", "perrin", "keziah TI-4431 + accounts"]);
    ev("facilities", "02-10", { desk: "1-05" }, [
      "",
      "ilka",
      "perrin",
      "desk 1-05, badge printed (Lomondry)",
    ]);
    ev("emailWritten", "02-18", {}, [
      "",
      "perrin",
      "corwin",
      "draft welcome mail for Keziah: 9:00, desk 1-05, plan",
    ]);
    ev("changesAsked", "02-19", {}, ["", "corwin", "perrin", "8:30 not 9:00. lab starts early"]);
    note("02-19 15:00", "perrin", "corwin", "changed to 8:30, once more please");
    ev("changesAsked", "02-22", {}, [
      "",
      "corwin",
      "perrin",
      "take the safety course out of monday, it is tuesday",
    ]);
    note(
      "02-23",
      "perrin",
      "corwin",
      "changed that too. it goes out tomorrow, I won't ask you a third time :)",
    );
    ev("emailSent", "02-24", {}, [
      "",
      "perrin",
      "Keziah Lomondry",
      "the welcome mail: Monday 1 March 8:30, desk 1-05, safety course Tuesday, ask for Odile Marchbanks",
    ]);
    ev("buddyAssign", "02-24 12:00", {}, [
      "",
      "perrin",
      "odile",
      "would you look after Keziah Lomondry on 1 March? Corwin named nobody",
    ]);
    ev("buddyMet", "03-01", {}, ["", "odile", "perrin", "Keziah and I had a good first day"]);
    note(
      "03-05",
      "perrin",
      "Keziah Lomondry",
      "your little survey about the first week, 1 to 5 and a comment",
    );
    note("03-11", "perrin", "Keziah Lomondry", "would you still find a minute for the survey?");
    ev("closed", "03-19", {}, [
      "",
      "perrin",
      "corwin",
      "no survey from Keziah after two weeks, I leave it and close the file",
    ]);
  },
);
onb(
  "h-o5",
  "history",
  {
    hire: "Ruben Stackhall",
    role: "software developer",
    manager: "brisa",
    start: "03-15",
    laptop: "Mac",
    buddy: "wim",
  },
  ({ ev, note }) => {
    ev("request", "02-10", {}, [
      "",
      "brisa",
      "perrin",
      "Ruben Stackhall, developer, 8 March, Mac, buddy Wim",
      { attach: "request form" },
    ]);
    note(
      "02-11",
      "perrin",
      "joss, ilka, dario",
      "Ruben Stackhall, Software, 8 March, Mac, contract attached",
      { attach: "signed contract" },
    );
    ev("payroll", "02-12", {}, ["", "dario", "perrin", "Stackhall registered as of 8 March"]);
    ev("stockOut", "02-15", {}, [
      "",
      "joss",
      "brisa",
      "macs: none. again. supplier says two to three weeks. linux?",
      { cc: "perrin" },
    ]);
    ev("laptopChoice", "02-16", { choice: "wait" }, ["", "brisa", "joss", "wait please"]);
    ev("facilities", "02-24", { desk: "3-11" }, [
      "03-03",
      "perrin",
      "brisa",
      "Ilka told me in the corridor last week that 3-11 is Ruben's",
    ]);
    ev("escalate", "03-01", {}, [
      "",
      "perrin",
      "sunniva",
      "Ruben starts in a week and there is still no Mac, Joss doesn't know when, what do we do?",
    ]);
    ev("moved", "03-01 17:40", { to: "03-15" }, [
      "",
      "sunniva",
      "perrin",
      "move them to the 15th",
      { cc: "brisa" },
    ]);
    note(
      "03-02",
      "perrin",
      "Ruben Stackhall",
      "we would like you to start on 15 March instead of the 8th, is that all right",
      { cc: "dario" },
    );
    ev("it", "03-08", { tag: "TI-4440" }, [
      "",
      "joss",
      "perrin",
      "stackhall's mac TI-4440. finally. accounts yes",
    ]);
    ev("emailWritten", "03-09", {}, [
      "",
      "perrin",
      "brisa",
      "welcome mail for Ruben, 9:00, 3-11, Wim, plan",
    ]);
    ev("emailApproved", "03-09 16:00", {}, ["", "brisa", "perrin", "great"]);
    ev("emailSent", "03-10", {}, [
      "",
      "perrin",
      "Ruben Stackhall",
      "the welcome mail: Monday 15 March, 9:00, desk 3-11, ask for Wim",
    ]);
    ev("buddyMet", "03-15", {});
    ev("survey", "03-19", { rating: 5 }, [
      "",
      "Ruben Stackhall",
      "perrin",
      "survey: 5, Wim met me at the door and was brilliant",
    ]);
  },
);

// ---- closed purchases ----
pur(
  "h-p1",
  "history",
  {
    requester: "stellan",
    item: "boxes of cable ties",
    qty: 12,
    price: 14,
    supplier: "Brightmoor Fasteners",
    po: "27-004",
  },
  ({ ev }) => {
    ev("request", "01-05", {}, [
      "",
      "stellan",
      "tobit",
      "need 12 boxes of cable ties, about 14 each, cost centre 410, Brightmoor again",
    ]);
    ev("order", "01-05 15:00", {}, [
      "",
      "tobit",
      "Brightmoor Fasteners",
      "order PO 27-004: 12 boxes of cable ties at 14.00",
    ]);
    ev("supplierConfirm", "01-06", { promised: "01-12" }, [
      "",
      "Brightmoor Fasteners",
      "tobit",
      "thanks for PO 27-004, delivery 12 January",
    ]);
    ev("delivery", "01-12", { good: 12 }, ["", "pavlo", "tobit", "27-004 12 boxes in"]);
    ev("invoice", "01-13", { no: "BF-881", qty: 12, amount: 168 }, [
      "",
      "Brightmoor Fasteners",
      "yusra",
      "invoice BF-881",
      { attach: "invoice" },
    ]);
    ev("payment", "02-11", { no: "BF-881", amount: 168 }, [
      "",
      "yusra",
      "tobit",
      "BF-881 went out with today's payment run",
    ]);
  },
);
pur(
  "h-p2",
  "history",
  {
    requester: "fenno",
    item: "lens holders",
    qty: 60,
    price: 27.5,
    supplier: "Corvane Labs",
    po: "27-007",
  },
  ({ ev, note }) => {
    ev("request", "01-11", {}, [
      "",
      "fenno",
      "tobit",
      "we are out of lens holders, 60 of them, 27.50 each at Corvane Labs, cost centre 220, before mid February",
      { cc: "maud" },
    ]);
    ev("headApproval", "01-12", {}, ["", "maud", "tobit", "fine by me, the holders"]);
    ev("order", "01-12 16:10", {}, [
      "",
      "tobit",
      "Corvane Labs",
      "order PO 27-007: 60 lens holders at 27.50",
      { cc: "fenno" },
    ]);
    ev("supplierConfirm", "01-14", { promised: "01-28" }, [
      "",
      "Corvane Labs",
      "tobit",
      "PO 27-007 confirmed, ships for 28 January",
    ]);
    ev("delivery", "01-28", { good: 40 }, [
      "",
      "pavlo",
      "tobit",
      "27-007 only 40 holders in the box, slip says 60",
    ]);
    note("01-28 15:30", "tobit", "Corvane Labs", "40 of 60 came - where are the other 20?");
    note("01-29", "Corvane Labs", "tobit", "sorry, the other 20 leave on 11 February");
    ev("invoice", "01-29 11:00", { no: "CL-2071", qty: 60, amount: 1650 }, [
      "",
      "Corvane Labs",
      "yusra",
      "invoice CL-2071 for all 60",
      { attach: "invoice" },
    ]);
    ev("hold", "02-01", {}, [
      "",
      "yusra",
      "tobit",
      "CL-2071 bills 60 holders, I have 40 as received. I put it aside until I hear from you, yes?",
    ]);
    note("02-01 14:00", "tobit", "yusra", "yes leave it - 20 still to come");
    ev("delivery", "02-11", { good: 20 }, [
      "",
      "pavlo",
      "tobit",
      "rest of 27-007, 20 pcs ok",
      { cc: "yusra" },
    ]);
    ev("payment", "02-25", { no: "CL-2071", amount: 1650 }, [
      "",
      "yusra",
      "tobit",
      "CL-2071 paid today",
    ]);
  },
);
pur(
  "h-p3",
  "history",
  {
    requester: "wim",
    item: "logic analysers",
    qty: 9,
    price: 980,
    supplier: "Veldhaus Electronics",
    po: "27-011",
  },
  ({ ev, note }) => {
    ev("request", "01-18", {}, [
      "",
      "wim",
      "tobit",
      "9 logic analysers LA-216, 980 each, cost centre 330, Veldhaus has them",
      { cc: "brisa", attach: "request form" },
    ]);
    ev("headApproval", "01-19", {}, ["", "brisa", "tobit", "yes to the analysers!"]);
    note(
      "01-19 14:00",
      "tobit",
      "henrike",
      "8,820 for Software, logic analysers, Brisa is ok with it - you too?",
    );
    ev("financeApproval", "01-21", {}, [
      "01-22",
      "tobit",
      "wim",
      "Henrike said yes on the phone last night - ordering now",
    ]);
    ev("order", "01-22 09:40", {}, [
      "",
      "tobit",
      "Veldhaus Electronics",
      "order PO 27-011: 9 logic analysers LA-216 at 980.00",
    ]);
    note("01-28", "tobit", "Veldhaus Electronics", "nothing from you on 27-011 - did you get it?");
    ev("supplierConfirm", "01-29", { promised: "02-10" }, [
      "",
      "Veldhaus Electronics",
      "tobit",
      "yes, apologies: three now, then two more lots, all by 10 March",
    ]);
    ev("delivery", "02-04", { good: 3 }, ["", "pavlo", "tobit", "3 analysers for wim (27-011)"]);
    ev("invoice", "02-05", { no: "VE-5530", qty: 3, amount: 2940 }, [
      "",
      "Veldhaus Electronics",
      "yusra",
      "invoice VE-5530 for the first three",
      { attach: "invoice" },
    ]);
    ev("delivery", "02-19", { good: 3 }, ["", "pavlo", "tobit", "again 3 on 27-011"]);
    ev("invoice", "02-22", { no: "VE-5561", qty: 3, amount: 2940 }, [
      "",
      "Veldhaus Electronics",
      "yusra",
      "invoice VE-5561, second lot",
      { attach: "invoice" },
    ]);
    ev("payment", "03-04", { no: "VE-5530", amount: 2940 }, [
      "",
      "yusra",
      "tobit",
      "paid today: VE-5530",
    ]);
    ev("delivery", "03-08", { good: 3 }, [
      "",
      "pavlo",
      "tobit, wim",
      "last 3 analysers, 27-011 complete",
    ]);
    ev("invoice", "03-09", { no: "VE-5590", qty: 3, amount: 2940 }, [
      "",
      "Veldhaus Electronics",
      "yusra",
      "invoice VE-5590, final lot",
      { attach: "invoice" },
    ]);
    ev("payment", "03-18", { no: "VE-5561", amount: 2940 }, ["", "yusra", "tobit", "VE-5561 paid"]);
    ev("payment", "03-25", { no: "VE-5590", amount: 2940 }, [
      "",
      "yusra",
      "tobit",
      "VE-5590 paid, a bit early, so nothing is open on 27-011",
    ]);
  },
);
pur(
  "h-p4",
  "history",
  {
    requester: "odile",
    item: "reference weights",
    qty: 10,
    price: 185,
    supplier: "Pellingworth Tools",
    po: "27-015",
  },
  ({ ev, note }) => {
    ev("request", "01-26", {}, [
      "",
      "odile",
      "tobit",
      "10 reference weights class F1, 185 each, cost centre 510, Pellingworth Tools",
      { cc: "corwin" },
    ]);
    ev("headApproval", "01-27", {}, ["", "corwin", "tobit", "ok"]);
    ev("order", "01-28", {}, [
      "",
      "tobit",
      "Pellingworth Tools",
      "order PO 27-015: 10 reference weights F1 at 185.00",
    ]);
    ev("supplierConfirm", "01-29", { promised: "02-09" }, [
      "",
      "Pellingworth Tools",
      "tobit",
      "confirmed for 9 February",
    ]);
    ev("delivery", "02-09", { good: 8, damaged: 2 }, [
      "",
      "pavlo",
      "tobit",
      "27-015: 10 weights, 2 have dents, put them aside",
      { cc: "odile" },
    ]);
    note(
      "02-09 16:00",
      "tobit",
      "Pellingworth Tools",
      "2 of 10 weights arrived dented - new ones or money back?",
    );
    ev("invoice", "02-10", { no: "PT-3308", qty: 10, amount: 1850 }, [
      "",
      "Pellingworth Tools",
      "yusra",
      "invoice PT-3308",
      { attach: "invoice" },
    ]);
    ev("hold", "02-11", {}, [
      "",
      "yusra",
      "tobit",
      "PT-3308 is for ten weights, two are damaged; what do I pay?",
    ]);
    ev("cancelRest", "02-15", { qty: 2 }, [
      "",
      "Pellingworth Tools",
      "tobit",
      "we cannot replace the two, here is a credit note over 370",
      { cc: "yusra", attach: "credit note" },
    ]);
    ev("payment", "03-11", { no: "PT-3308", amount: 1480 }, [
      "",
      "yusra",
      "tobit",
      "paid PT-3308 less the credit, 1,480",
    ]);
  },
);
pur(
  "h-p5",
  "history",
  {
    requester: "wim",
    item: "standing desks",
    qty: 4,
    price: 520,
    supplier: "Skerrow Packaging",
    po: null,
  },
  ({ ev, note }) => {
    ev("request", "02-08", {}, [
      "",
      "wim",
      "tobit",
      "4 standing desks for the bench, 520 each, cost centre 330",
      { cc: "brisa" },
    ]);
    ev("rejected", "02-10", {}, [
      "",
      "brisa",
      "tobit",
      "not this quarter, sorry Wim, please drop it",
      { cc: "wim" },
    ]);
    note("02-10 15:00", "tobit", "wim", "ok, binned it");
  },
);
pur(
  "h-p6",
  "history",
  {
    requester: "stellan",
    item: "foam inserts",
    qty: 300,
    price: 3.2,
    supplier: "Skerrow Packaging",
    po: "27-022",
  },
  ({ ev, note }) => {
    ev("request", "02-01", {}, [
      "",
      "stellan",
      "tobit",
      "300 foam inserts at 3.20, cc 410, Skerrow",
      { cc: "renske" },
    ]);
    ev("headApproval", "02-01 17:00", {}, ["", "renske", "tobit", "yes yes go"]);
    ev("order", "02-02", {}, [
      "",
      "tobit",
      "Skerrow Packaging",
      "order PO 27-022: 300 foam inserts at 3.20",
    ]);
    ev("supplierConfirm", "02-03", { promised: "02-12" }, [
      "",
      "Skerrow Packaging",
      "tobit",
      "all good, 12 Feb",
    ]);
    ev("delivery", "02-12", { good: 220 }, [
      "",
      "pavlo",
      "tobit",
      "220 foam things 27-022, rest missing",
    ]);
    note("02-15", "tobit", "Skerrow Packaging", "80 inserts short on 27-022 - when?");
    note("02-24", "tobit", "Skerrow Packaging", "still waiting for the 80 - any date at all?");
    ev("cancelRest", "03-03", { qty: 80 }, [
      "",
      "tobit",
      "Skerrow Packaging",
      "please forget the 80, we found another way",
      { cc: "stellan, yusra" },
    ]);
    ev("invoice", "03-04", { no: "SK-119", qty: 220, amount: 710 }, [
      "",
      "Skerrow Packaging",
      "yusra",
      "invoice SK-119 over 710.00 for 220 inserts",
      { attach: "invoice" },
    ]);
    ev("payment", "03-18", { no: "SK-119", amount: 710 }, [
      "",
      "yusra",
      "tobit",
      "SK-119 is six euros over what I work out, I let it pass and paid 710",
    ]);
  },
);

// ---- running onboardings: T1 16 April, T2 7 May, T3 28 May ----
onb(
  "o01",
  "running",
  {
    hire: "Jon Arkwell",
    role: "software developer",
    manager: "brisa",
    start: "05-03",
    laptop: "Mac",
    buddy: "wim",
  },
  ({ ev, note, dev }) => {
    ev("request", "04-06", {}, [
      "",
      "brisa",
      "perrin",
      "Jon Arkwell joins as developer on 3 May, Mac, Wim is buddy",
      { attach: "request form" },
    ]);
    note(
      "04-07",
      "perrin",
      "joss, ilka, dario",
      "Jon Arkwell, Software, 3 May, Mac, contract attached",
      { attach: "signed contract" },
    );
    ev("facilities", "04-09", { desk: "3-05" }, [
      "",
      "ilka",
      "perrin",
      "desk 3-05 and badge for Arkwell",
    ]);
    ev("stockOut", "04-12", {}, [
      "",
      "joss",
      "brisa",
      "arkwell: mac out of stock. linux or wait",
      { cc: "perrin" },
    ]);
    ev("laptopChoice", "04-13", { choice: "wait" }, ["", "brisa", "joss", "wait :)"]);
    ev("payroll", "04-14", {}, [
      "04-27",
      "perrin",
      "brisa",
      "Dario told me on the phone two weeks ago that Jon Arkwell is all registered, forgot to pass it on",
    ]);
    ev("it", "04-22", { tag: "TI-4461" }, ["04-23 17:00", "sheet", "", "", { kind: "sheet" }]);
    ev("emailWritten", "04-26", {}, [
      "",
      "perrin",
      "brisa",
      "draft welcome mail for Jon Arkwell, 9:00, 3-05, ask for Wim, first-week plan",
    ]);
    ev("emailApproved", "04-27 15:00", {}, ["", "brisa", "perrin", "perfect"]);
    ev("emailSent", "04-28", {}, [
      "",
      "perrin",
      "Jon Arkwell",
      "the welcome mail: Monday 3 May, 9:00, desk 3-05, ask for Wim Tarkett",
    ]);
    ev("buddyMet", "05-03", {}, [
      "05-05",
      "wim",
      "brisa",
      "Jon's in since Monday, showed them the bench, already found a bug",
    ]);
    ev("survey", "05-07 12:00", { rating: 3 }, [
      "",
      "Jon Arkwell",
      "perrin",
      "first-week survey: 3 of 5, fine but the VPN took two days",
    ]);
  },
);
onb(
  "o02",
  "running",
  {
    hire: "John Arkell",
    role: "machine operator",
    manager: "renske",
    start: "05-10",
    laptop: "Linux",
    buddy: "stellan",
  },
  ({ ev, note, dev }) => {
    note(
      "04-13",
      "renske",
      "perrin",
      "John Arkell, machine operator, 10 May, Stellan looks after him, that's it (forgets the laptop)",
    );
    note("04-14", "perrin", "renske", "which laptop for John Arkell? it isn't in your mail");
    ev("request", "04-15", {}, ["", "renske", "perrin", "linux"]);
    note(
      "04-16",
      "perrin",
      "joss, ilka, dario",
      "John Arkell, Production, 10 May, Linux (not to be mixed up with Jon Arkwell!), contract attached",
      { attach: "signed contract" },
    );
    ev("payroll", "04-20", {}, ["", "dario", "perrin", "John Arkell is registered"]);
    ev("facilities", "04-27", { desk: "0-09" }, [
      "04-28",
      "ilka",
      "perrin",
      "John Arkell: desk 0-09, badge ready",
      { x: "x1" },
    ]);
    ev("cancelled", "04-29", {}, [
      "",
      "perrin",
      "joss, ilka, dario",
      "John Arkell called, he has withdrawn, so please stop everything for the 10th of May",
      { cc: "renske" },
    ]);
    note(
      "04-30",
      "dario",
      "perrin",
      "I have cancelled the registration of Jon Arkwell as you asked (this is a slip: he means John Arkell)",
    );
    note(
      "04-30 15:00",
      "dario",
      "perrin",
      "correction: I mixed the two up; Arkell is cancelled, Arkwell is registered again, nothing was lost",
    );
  },
);
onb(
  "o03",
  "running",
  {
    hire: "Daria Fenwick",
    role: "optics engineer",
    manager: "maud",
    start: "05-17",
    laptop: "Mac",
    buddy: "fenno",
  },
  ({ ev, note, dev }) => {
    ev("request", "04-20", {}, [
      "",
      "maud",
      "perrin",
      "Daria Fenwick, optics engineer, 17 May, Mac; Fenno will take care of her",
      { attach: "request form" },
    ]);
    note(
      "04-21",
      "perrin",
      "joss, ilka, dario",
      "Daria Fenwick (Dario, no relation, I know) 17 May, Optics, Mac",
    );
    ev("contractMissing", "04-22", {}, [
      "",
      "dario",
      "perrin",
      "Fenwick: the signed contract was not with it",
    ]);
    ev("contractFile", "04-26", {}, [
      "",
      "perrin",
      "dario",
      "Daria's contract, sorry",
      { attach: "signed contract" },
    ]);
    ev("payroll", "04-27", {}, ["", "dario", "perrin", "Fenwick registered, thank you"]);
    ev("facilities", "04-28", { desk: "2-11" }, [
      "04-28",
      "ilka",
      "perrin",
      "Daria Fenwick: desk 2-11, badge ready",
      { x: "x1" },
    ]);
    ev("it", "05-04", { tag: "TI-4466" }, [
      "",
      "joss",
      "perrin",
      "fenwick mac TI-4466, accounts done",
    ]);
    ev("emailWritten", "05-06", {}, [
      "",
      "perrin",
      "maud",
      "welcome mail draft for Daria, 9:00, 2-11, Fenno, plan",
    ]);
    ev("changesAsked", "05-07 10:00", {}, [
      "",
      "maud",
      "perrin",
      "could she come at 10, I'm at the dentist (long story)",
    ]);
    note("05-10", "perrin", "maud", "10:00 it is, new version below");
    ev("changesAsked", "05-10 16:00", {}, [
      "",
      "maud",
      "perrin",
      "sorry, one more: lunch with the team on Monday should be in it",
    ]);
    note("05-11", "perrin", "maud", "lunch is in. Sending it tomorrow whatever happens :)");
    ev("emailSent", "05-12", {}, [
      "",
      "perrin",
      "Daria Fenwick",
      "the welcome mail: Monday 17 May 10:00, desk 2-11, ask for Fenno, lunch with the team",
    ]);
    ev("buddyMet", "05-17", {}, ["", "fenno", "maud", "Daria's here, tour done, lunch was great"]);
    ev("survey", "05-21", { rating: 2 }, [
      "05-24",
      "Daria Fenwick",
      "perrin",
      "survey: 2 of 5, no access to the optics share all week, felt in the way",
    ]);
  },
);
onb(
  "o04",
  "running",
  {
    hire: "Tamsin Orrelby",
    role: "calibration assistant",
    manager: "corwin",
    start: "05-24",
    laptop: "Linux",
    buddy: "odile",
  },
  ({ ev, note, dev }) => {
    ev("request", "04-26", {}, [
      "",
      "corwin",
      "perrin",
      "Tamsin Orrelby. calibration assistant. 24 May. linux. Odile.",
    ]);
    note(
      "04-27",
      "perrin",
      "joss, ilka, dario",
      "Tamsin Orrelby, Calibration, 24 May, Linux, contract attached",
      { attach: "signed contract" },
    );
    ev("payroll", "04-29", {}, ["", "dario", "perrin", "Orrelby registered as of 24 May"]);
    note("05-03", "joss", "perrin", "orrelby accounts exist, laptop is still on a boat somewhere");
    ev("it", "05-12", { tag: "TI-4470" }, ["", "joss", "perrin", "orrelby box arrived, TI-4470"]);
    ev("emailWritten", "05-17", {}, [
      "",
      "perrin",
      "corwin",
      "draft welcome mail for Tamsin, 8:30, desk to be told at reception, Odile",
    ]);
    ev("emailApproved", "05-18", {}, ["", "corwin", "perrin", "fine. where is the desk"]);
    ev("emailSent", "05-19", {}, [
      "",
      "perrin",
      "Tamsin Orrelby",
      "the welcome mail: Monday 24 May 8:30, reception tells you your desk, ask for Odile Marchbanks",
    ]);
    dev(
      "05-19",
      "The welcome email went out although Facilities had not confirmed the desk and badge.",
    );
    dev(
      "05-17",
      "Facilities had not confirmed five working days before the start (17 May) and it was not escalated to the Head of People.",
    );
    ev("facilities", "05-21", { desk: "1-07" });
    ev("buddyMet", "05-24", {}, [
      "05-26",
      "odile",
      "corwin",
      "a long mail about the balance room, and that Tamsin, who started on Monday and whom I showed everything, is quick",
    ]);
  },
);
onb(
  "o05",
  "running",
  {
    hire: "Bastian Krolloway",
    role: "software developer",
    manager: "brisa",
    start: "05-18",
    laptop: "Mac",
    buddy: null,
  },
  ({ ev, note, dev }) => {
    ev("request", "04-15 16:30", {}, [
      "04-19",
      "brisa",
      "perrin",
      "Bastian Krolloway, developer, 10 May, Mac, no buddy yet",
      { attach: "request form" },
    ]);
    note(
      "04-19 15:00",
      "perrin",
      "joss, ilka, dario",
      "Bastian Krolloway, Software, 10 May, Mac, contract attached",
      { attach: "signed contract" },
    );
    ev("payroll", "04-21", {}, ["", "dario", "perrin", "Krolloway registered as of 10 May"]);
    ev("facilities", "04-23", { desk: "3-12" }, [
      "",
      "ilka",
      "perrin",
      "1. desk 3-12 2. badge done (Krolloway)",
    ]);
    note("04-29", "joss", "perrin", "krolloway mac: customs. no date");
    ev("escalate", "05-03", {}, [
      "",
      "perrin",
      "sunniva",
      "Bastian is due on Monday next and there's no Mac, can we move him?",
    ]);
    ev("moved", "05-03 18:10", { to: "05-18" }, [
      "",
      "sunniva",
      "perrin",
      "Tue 18 May. tell them",
      { cc: "brisa" },
    ]);
    note("05-04", "perrin", "Bastian Krolloway", "new start Tuesday 18 May", { cc: "dario, ilka" });
    ev("it", "05-11", { tag: "TI-4468" }, [
      "05-11",
      "joss",
      "brisa",
      "krolloway's mac is on my table, TI-4468, accounts ok (Perrin is not on this mail)",
    ]);
    ev("emailWritten", "05-12", {}, [
      "",
      "perrin",
      "brisa",
      "welcome mail for Bastian, Tuesday 18 May 9:00, 3-12",
    ]);
    ev("emailApproved", "05-12 15:00", {}, ["", "brisa", "perrin", "yes!"]);
    ev("emailSent", "05-14", {}, [
      "",
      "perrin",
      "Bastian Krolloway",
      "the welcome mail: Tuesday 18 May, 9:00, desk 3-12, ask for Brisa",
    ]);
    dev("05-14", "The welcome email went out two working days before the start, not three.");
    ev("buddyAssign", "05-14 12:00", {}, [
      "05-18",
      "perrin",
      "brisa",
      "Wim said on Friday he'd take Bastian under his wing",
    ]);
    ev("buddyMet", "05-18", {});
    ev("survey", "05-25", { rating: 4 }, [
      "",
      "Bastian Krolloway",
      "perrin",
      "survey, bit late: 4, good start, good coffee",
    ]);
  },
);
onb(
  "o06",
  "running",
  {
    hire: "Elowen Pascoe-Rudd",
    role: "assembly lead",
    manager: "renske",
    start: "06-01",
    laptop: "Linux",
    buddy: "stellan",
  },
  ({ ev, note, dev }) => {
    ev("request", "05-04", {}, [
      "",
      "renske",
      "perrin",
      "Elowen Pascoe-Rudd, assembly lead, starts Tue 1 June, linux, Stellan",
      { attach: "request form" },
    ]);
    note(
      "05-05",
      "perrin",
      "joss, ilka, dario",
      "Elowen Pascoe-Rudd, Production, 1 June, Linux, contract attached",
      { attach: "signed contract" },
    );
    ev("facilities", "05-10", { desk: "0-16" }, [
      "",
      "ilka",
      "perrin",
      "Pascoe-Rudd: desk 0-16, badge ready",
    ]);
    ev("payroll", "05-12", {}, ["", "dario", "perrin", "Pascoe-Rudd registered"]);
    note("05-20", "joss", "perrin", "pascoe-rudd: accounts yes. laptop no");
    note(
      "05-26",
      "perrin",
      "joss",
      "Elowen starts on Tuesday, is the laptop coming? I can't write the welcome mail like this",
      { x: "x3" },
    );
    dev(
      "05-25",
      "IT had not confirmed five working days before the start (25 May) and it was not escalated to the Head of People.",
    );
  },
);
onb(
  "o07",
  "running",
  {
    hire: "Lorcan Whitbeck",
    role: "test engineer",
    manager: "brisa",
    start: "06-07",
    laptop: "Linux",
    buddy: "wim",
  },
  ({ ev, note }) => {
    ev("request", "05-10", {}, [
      "",
      "brisa",
      "perrin",
      "Lorcan Whitbeck, test engineer, 7 June, Linux, Wim",
      { attach: "request form" },
    ]);
    note(
      "05-10 16:00",
      "perrin",
      "joss, ilka, dario",
      "Lorcan Whitbeck, Software, 7 June, Linux, contract attached",
      { attach: "signed contract" },
    );
    ev("it", "05-13", { tag: "TI-4473" }, [
      "",
      "joss",
      "perrin",
      "whitbeck TI-4473 accounts done, that was quick",
    ]);
    ev("payroll", "05-18", {}, [
      "05-19",
      "dario",
      "perrin",
      "Lorcan Whitbeck is registered",
      { x: "x4" },
    ]);
    ev("facilities", "05-20", { desk: "3-14" }, [
      "",
      "ilka",
      "perrin",
      "Whitbeck 3-14, badge ready",
    ]);
    ev("emailWritten", "05-27", {}, [
      "",
      "perrin",
      "brisa",
      "welcome mail draft for Lorcan, 9:00, 3-14, Wim, plan. ok like this?",
    ]);
  },
);
onb(
  "o08",
  "running",
  {
    hire: "Mirela Hontzer",
    role: "purchasing assistant",
    manager: "renske",
    start: "06-14",
    laptop: "Linux",
    buddy: "tobit",
  },
  ({ ev, note }) => {
    ev("request", "05-12", {}, [
      "",
      "renske",
      "perrin",
      "Mirela Hontzer for Purchasing, 14 June, linux, sits with Tobit who shows her everything",
    ]);
    note("05-13", "perrin", "joss, ilka, dario", "Mirela Hontzer, Purchasing, 14 June, Linux");
    ev("contractMissing", "05-19", {}, [
      "05-19",
      "dario",
      "perrin",
      "for Mirela Hontzer the signed contract is missing; I need it to go on",
      { x: "x4" },
    ]);
    ev("facilities", "05-21", { desk: "1-12" }, [
      "",
      "ilka",
      "perrin",
      "Hontzer: 1-12, badge printed",
    ]);
    ev("it", "05-25", { tag: "TI-4477" }, ["", "joss", "perrin", "hontzer TI-4477, all on"]);
  },
);
onb(
  "o09",
  "running",
  {
    hire: "Casimir Bellwether",
    role: "warehouse worker",
    manager: "renske",
    start: "06-07",
    laptop: "Linux",
    buddy: "pavlo",
  },
  ({ ev, note, dev }) => {
    ev("request", "05-13", {}, [
      "",
      "renske",
      "perrin",
      "Casimir Bellwether for the warehouse, 7 June, linux, Pavlo",
      { attach: "request form" },
    ]);
    note(
      "05-14",
      "perrin",
      "joss, ilka, dario",
      "Casimir Bellwether, warehouse, 7 June, Linux, contract attached",
      { attach: "signed contract" },
    );
    ev("facilities", "05-18", { desk: "G-02" }, [
      "",
      "ilka",
      "perrin",
      "Bellwether G-02, badge ready",
    ]);
    ev("payroll", "05-20", {}, ["", "dario", "perrin", "Bellwether is registered as of 7 June"]);
    ev("cancelled", "05-24", {}, [
      "05-27",
      "renske",
      "pavlo",
      "about the summer shifts; in passing: since Casimir isn't coming after all you are one short in June, Perrin knows since Monday",
    ]);
    dev(
      "05-27",
      "The tracking sheet still shows Casimir Bellwether as on track although the offer was withdrawn.",
    );
  },
);
onb(
  "o10",
  "running",
  {
    hire: "Ottilie Farrant-Voss",
    role: "optics technician",
    manager: "maud",
    start: null,
    laptop: "Linux",
    buddy: "fenno",
  },
  ({ ev, note }) => {
    note(
      "05-19",
      "maud",
      "perrin",
      "a wonderful person called Ottilie Farrant-Voss will join us as optics technician, Linux, with Fenno (no start date anywhere)",
    );
    ev("returned", "05-20", {}, [
      "",
      "perrin",
      "maud",
      "when does Ottilie start? I can't do anything without the date",
    ]);
  },
);
onb(
  "o11",
  "running",
  {
    hire: "Hamish Torvane",
    role: "calibration engineer",
    manager: "corwin",
    start: "06-14",
    laptop: "Mac",
    buddy: "odile",
  },
  ({ ev, note }) => {
    ev("request", "05-17", {}, [
      "",
      "corwin",
      "perrin",
      "Hamish Torvane. calibration engineer. 14 June. mac. Odile.",
      { attach: "request form" },
    ]);
    note(
      "05-18",
      "perrin",
      "joss, ilka, dario",
      "Hamish Torvane, Calibration, 14 June, Mac, contract attached",
      { attach: "signed contract" },
    );
    ev("payroll", "05-21", {}, ["", "dario", "perrin", "Torvane registered as of 14 June"]);
    ev("stockOut", "05-25", {}, [
      "",
      "joss",
      "corwin",
      "torvane: no macs till july probably. take a linux one or wait?",
      { cc: "perrin" },
    ]);
    note("05-26", "perrin", "joss", "and has Corwin said anything about Hamish's Mac?", {
      x: "x3",
    });
    ev("facilities", "05-26", { desk: "1-09" }, [
      "",
      "ilka",
      "perrin",
      "Torvane: desk 1-09. badge ready.",
    ]);
  },
);
onb(
  "o12",
  "running",
  {
    hire: "Yolande Prixley",
    role: "production planner",
    manager: "renske",
    start: "06-28",
    laptop: "Mac",
    buddy: "stellan",
  },
  ({ ev, note }) => {
    ev("request", "05-26", {}, [
      "",
      "renske",
      "perrin",
      "Yolande Prixley, planner, 28 June, mac, Stellan shows her around",
      { attach: "request form" },
    ]);
    note(
      "05-27",
      "perrin",
      "joss, ilka, dario",
      "Yolande Prixley, Production, 28 June, Mac, contract attached",
      { attach: "signed contract" },
    );
  },
);

// ---- running purchases ----
pur(
  "p01",
  "running",
  {
    requester: "fenno",
    item: "lens mounts",
    qty: 40,
    price: 62,
    supplier: "Corvane Labs",
    po: "27-041",
  },
  ({ ev, note }) => {
    ev("request", "04-06", {}, [
      "",
      "fenno",
      "tobit",
      "40 lens mounts M22, 62 each, Corvane Labs, cost centre 220",
      { cc: "maud" },
    ]);
    ev("headApproval", "04-07", {}, ["", "maud", "tobit", "yes of course"]);
    ev("order", "04-08", {}, [
      "",
      "tobit",
      "Corvane Labs",
      "order PO 27-041: 40 lens mounts M22 at 62.00",
    ]);
    ev("supplierConfirm", "04-09", { promised: "04-22" }, [
      "",
      "Corvane Labs",
      "tobit",
      "PO 27-041 confirmed for 22 April",
    ]);
    ev("delivery", "04-20", { good: 25 }, [
      "04-21",
      "pavlo",
      "tobit",
      "25 mounts for fenno 27-041, 15 short",
    ]);
    ev("rest", "04-22", { promised: "05-06" }, [
      "",
      "Corvane Labs",
      "tobit",
      "the last 15 mounts follow by 6 May",
    ]);
    ev("invoice", "04-23", { no: "CL-2199", qty: 40, amount: 2480 }, [
      "",
      "Corvane Labs",
      "yusra",
      "invoice CL-2199 for 40 mounts",
      { attach: "invoice" },
    ]);
    ev("hold", "04-26", {}, [
      "04-26",
      "yusra",
      "tobit",
      "CL-2199: 40 billed, 25 here. I keep it aside",
    ]);
    ev("delivery", "05-06", { good: 15 }, [
      "05-06",
      "pavlo",
      "tobit",
      "the 15 mounts of 27-041 are in, all ok",
      { x: "x2" },
    ]);
    ev("payment", "05-20", { no: "CL-2199", amount: 2480 }, ["", "yusra", "tobit", "CL-2199 paid"]);
  },
);
pur(
  "p02",
  "running",
  {
    requester: "stellan",
    item: "torque drivers",
    qty: 6,
    price: 890,
    supplier: "Pellingworth Tools",
    po: "27-043",
  },
  ({ ev, note, dev }) => {
    ev("request", "04-07", {}, [
      "",
      "stellan",
      "tobit",
      "6 torque drivers TD-80, 890 each, Pellingworth, cc 410, attached",
      { cc: "renske", attach: "request form" },
    ]);
    ev("headApproval", "04-08", {}, ["", "renske", "tobit", "ok go"]);
    note(
      "04-08 15:00",
      "tobit",
      "henrike",
      "5,340 for Production, torque drivers - fine with you?",
    );
    ev("financeApproval", "04-12", {}, [
      "04-19",
      "tobit",
      "stellan",
      "ah yes - Henrike ok'd the drivers on the phone last Monday, forgot to tell you",
    ]);
    ev("order", "04-13", {}, [
      "",
      "tobit",
      "Pellingworth Tools",
      "order PO 27-043: 6 torque drivers TD-80 at 890.00",
    ]);
    ev("supplierConfirm", "04-15", { promised: "04-28" }, [
      "",
      "Pellingworth Tools",
      "tobit",
      "27-043 noted, 28 April",
    ]);
    ev("delivery", "04-28", { good: 5, damaged: 1 }, [
      "",
      "pavlo",
      "tobit",
      "27-043 six drivers, one box crushed and the head is bent",
    ]);
    note("04-28 16:30", "tobit", "Pellingworth Tools", "one TD-80 arrived bent - need a new one");
    ev("rest", "04-29", { promised: "05-19" }, [
      "",
      "Pellingworth Tools",
      "tobit",
      "replacement goes out, with you by 19 May",
    ]);
    ev("invoice", "04-30", { no: "PT-3391", qty: 6, amount: 5340 }, [
      "",
      "Pellingworth Tools",
      "yusra",
      "invoice PT-3391 for six TD-80",
      { attach: "invoice" },
    ]);
    ev("hold", "04-30 17:00", {}, [
      "",
      "yusra",
      "tobit",
      "PT-3391 just came: do I wait with it because of the bent one?",
      {},
    ]);
    ev("delivery", "05-19", { good: 1 }, ["05-21 17:00", "sheet", "", "", { kind: "sheet" }]);
    ev("payment", "05-27", { no: "PT-3391", amount: 5340 }, [
      "",
      "yusra",
      "tobit",
      "PT-3391 out today in full",
    ]);
  },
);
pur(
  "p03",
  "running",
  {
    requester: "stellan",
    item: "rolls of labels",
    qty: 10,
    price: 18,
    supplier: "Nimbury Print",
    po: "27-044",
  },
  ({ ev, note }) => {
    ev("request", "04-08", {}, [
      "",
      "stellan",
      "tobit",
      "10 rolls of labels, 18 each, Nimbury, cc 410",
    ]);
    ev("order", "04-08 16:20", {}, [
      "",
      "tobit",
      "Nimbury Print",
      "order PO 27-044: 10 rolls of labels at 18.00",
    ]);
    ev("supplierConfirm", "04-09", { promised: "04-14" }, [
      "",
      "Nimbury Print",
      "tobit",
      "automatic order confirmation for PO 27-044, delivery 14 April",
    ]);
    ev("delivery", "04-14", { good: 10 }, [
      "04-22",
      "stellan",
      "yusra",
      "the labels? had them for ages, all 10",
    ]);
    ev("invoice", "04-15", { no: "NP-70412", qty: 10, amount: 180 }, [
      "",
      "Nimbury Print",
      "yusra",
      "invoice NP-70412",
      { attach: "invoice" },
    ]);
    note("04-21", "yusra", "stellan", "have the labels of 27-044 come? the warehouse has nothing");
    ev("payment", "04-29", { no: "NP-70412", amount: 180 }, [
      "",
      "yusra",
      "tobit",
      "paid: NP-70412",
    ]);
  },
);
pur(
  "p04",
  "running",
  {
    requester: "wim",
    item: "sensor boards",
    qty: 120,
    price: 31,
    supplier: "Veldhaus Electronics",
    po: "27-046",
  },
  ({ ev, note }) => {
    ev("request", "04-19", {}, [
      "",
      "wim",
      "tobit",
      "120 sensor boards SB-9 rev C, 31 each, Veldhaus, cost centre 330",
      { cc: "brisa" },
    ]);
    ev("headApproval", "04-20", {}, ["", "brisa", "tobit", "approved!"]);
    ev("order", "04-20 14:00", {}, [
      "",
      "tobit",
      "Veldhaus Electronics",
      "order PO 27-046: 120 sensor boards SB-9 rev C at 31.00",
    ]);
    ev("supplierConfirm", "04-22", { promised: "05-20" }, [
      "",
      "Veldhaus Electronics",
      "tobit",
      "27-046: we send in three lots, the last on 20 May",
    ]);
    ev("delivery", "04-30", { good: 50 }, ["", "pavlo", "tobit", "50 boards 27-046"]);
    ev("invoice", "05-03", { no: "VE-5702", qty: 50, amount: 1550 }, [
      "",
      "Veldhaus Electronics",
      "yusra",
      "invoice VE-5702, first lot, 50 boards",
      { attach: "invoice" },
    ]);
    ev("delivery", "05-12", { good: 50 }, [
      "",
      "pavlo",
      "tobit",
      "again 50 boards, wim took them right away",
    ]);
    ev("invoice", "05-13", { no: "VE-5733", qty: 50, amount: 1550 }, [
      "",
      "Veldhaus Electronics",
      "yusra",
      "invoice VE-5733, second lot, 50 boards",
      { attach: "invoice" },
    ]);
    ev("payment", "05-27", { no: "VE-5702", amount: 1550 }, [
      "",
      "yusra",
      "tobit",
      "VE-5702 in today's run",
    ]);
  },
);
pur(
  "p05",
  "running",
  {
    requester: "stellan",
    item: "shipping crates",
    qty: 200,
    price: 9.5,
    supplier: "Skerrow Packaging",
    po: "27-047",
  },
  ({ ev, note }) => {
    ev("request", "04-20", {}, [
      "",
      "stellan",
      "tobit",
      "200 shipping crates, 9.50, Skerrow, cc 410, for the May export",
      { cc: "renske" },
    ]);
    ev("headApproval", "04-20 17:30", {}, ["", "renske", "tobit", "crates ok"]);
    ev("order", "04-21", {}, [
      "",
      "tobit",
      "Skerrow Packaging",
      "order PO 27-047: 200 shipping crates at 9.50",
    ]);
    ev("supplierConfirm", "04-22", { promised: "05-05" }, [
      "",
      "Skerrow Packaging",
      "tobit",
      "crates on 5 May, cheers",
    ]);
    ev("delivery", "05-06", { good: 140 }, [
      "05-06",
      "pavlo",
      "tobit",
      "140 crates of 27-047, 60 missing",
      { x: "x2" },
    ]);
    note("05-07 09:00", "tobit", "Skerrow Packaging", "60 crates short - when do they come?");
    ev("cancelRest", "05-11", { qty: 60 }, [
      "05-18",
      "yusra",
      "tobit",
      "SK-164 bills 140 crates. you told me at lunch last week the other 60 are off, so this is the lot, right?",
    ]);
    ev("invoice", "05-17", { no: "SK-164", qty: 140, amount: 1330 }, [
      "",
      "Skerrow Packaging",
      "yusra",
      "invoice SK-164 for 140 crates",
      { attach: "invoice" },
    ]);
    ev("payment", "05-27", { no: "SK-164", amount: 1330 }, ["", "yusra", "tobit", "SK-164 paid"]);
  },
);
pur(
  "p06",
  "running",
  {
    requester: "odile",
    item: "argon bottles",
    qty: 4,
    price: 140,
    supplier: "Lindqvar Gases",
    po: "27-048",
  },
  ({ ev, note, dev }) => {
    ev("request", "04-21", {}, [
      "",
      "odile",
      "tobit",
      "4 bottles of argon 5.0, 140 each, Lindqvar, cost centre 510, we run dry on Friday",
      { cc: "corwin" },
    ]);
    ev("order", "04-21 15:00", {}, [
      "",
      "tobit",
      "Lindqvar Gases",
      "order PO 27-048: 4 bottles argon 5.0 at 140.00, urgent",
    ]);
    dev("04-21", "The argon was ordered before the head of department had approved it.");
    ev("supplierConfirm", "04-22", { promised: "04-23" }, [
      "",
      "Lindqvar Gases",
      "tobit",
      "27-048 tomorrow",
    ]);
    ev("delivery", "04-23", { good: 4 }, [
      "",
      "pavlo",
      "tobit",
      "4 bottles, 27-048, outside in the cage",
    ]);
    ev("headApproval", "04-26", {}, ["", "corwin", "tobit", "argon ok. ask me before next time"]);
    ev("invoice", "04-27", { no: "LG-9011", qty: 4, amount: 560 }, [
      "",
      "Lindqvar Gases",
      "yusra",
      "invoice LG-9011",
      { attach: "invoice" },
    ]);
    ev("payment", "05-20", { no: "LG-9011", amount: 560 }, ["", "yusra", "tobit", "LG-9011 paid"]);
    ev("payment", "05-27", { no: "LG-9011", amount: 560 }, [
      "05-28",
      "Lindqvar Gases",
      "yusra",
      "we have received 560.00 for LG-9011 twice, on the 20th and the 27th; refund or set off?",
    ]);
    dev("05-27", "The invoice LG-9011 was paid twice (20 and 27 May); 560 is to come back.");
  },
);
pur(
  "p07",
  "running",
  {
    requester: "odile",
    item: "optical flats",
    qty: 12,
    price: 210,
    supplier: "Corvane Labs",
    po: "27-050",
  },
  ({ ev, note, dev }) => {
    ev("request", "04-26", {}, [
      "",
      "odile",
      "tobit",
      "12 optical flats 50 mm, 210 each, from Corvane Labs, cost centre 510",
      { cc: "corwin", attach: "request form" },
    ]);
    ev("headApproval", "04-27", {}, ["", "corwin", "tobit", "approved"]);
    ev("wrongOrder", "04-28", {}, [
      "",
      "tobit",
      "Corvane Logistics",
      "order PO 27-050: 12 optical flats 50 mm at 210.00",
    ]);
    note(
      "04-30",
      "Corvane Logistics",
      "tobit",
      "we move parcels, we don't make optical flats. you may want Corvane Labs?",
    );
    ev("order", "04-30 15:00", {}, [
      "",
      "tobit",
      "Corvane Labs",
      "order PO 27-050: 12 optical flats 50 mm at 210.00 - went to the wrong Corvane first, sorry",
    ]);
    dev(
      "04-28",
      "The order 27-050 first went to the wrong supplier (Corvane Logistics instead of Corvane Labs).",
    );
    ev("supplierConfirm", "05-04", { promised: "05-25" }, [
      "",
      "Corvane Labs",
      "tobit",
      "27-050 confirmed, 25 May",
    ]);
    ev("delivery", "05-25", { good: 12 }, [
      "05-26",
      "pavlo",
      "tobit",
      "12 glass discs in, 27-050, not opened, odile checks",
    ]);
    note("05-28", "odile", "tobit", "the twelve flats are measured and all good", { x: "x5" });
    ev("invoice", "05-26", { no: "CL-2260", qty: 12, amount: 2520 }, [
      "",
      "Corvane Labs",
      "yusra",
      "invoice CL-2260",
      { attach: "invoice" },
    ]);
  },
);
pur(
  "p08",
  "running",
  {
    requester: "fenno",
    item: "lab stools",
    qty: 8,
    price: 450,
    supplier: "Skerrow Packaging",
    po: null,
  },
  ({ ev, note }) => {
    ev("request", "04-28", {}, [
      "",
      "fenno",
      "tobit",
      "8 new lab stools, 450 each, our backs hurt, cost centre 220",
      { cc: "maud" },
    ]);
    ev("rejected", "05-03", {}, [
      "",
      "maud",
      "fenno",
      "I love you all but not for 450 a stool. no.",
      { cc: "tobit" },
    ]);
  },
);
pur(
  "p09",
  "running",
  {
    requester: "odile",
    item: "climate sensors",
    qty: 3,
    price: 3200,
    supplier: "Veldhaus Electronics",
    po: "27-055",
  },
  ({ ev, note }) => {
    ev("request", "05-03", {}, [
      "",
      "odile",
      "tobit",
      "3 climate sensors for the balance room, 3,200 each, Veldhaus, cost centre 510",
      { cc: "corwin" },
    ]);
    ev("headApproval", "05-04", {}, ["", "corwin", "tobit", "approve"]);
    note(
      "05-05",
      "tobit",
      "henrike",
      "9,600 for Calibration, climate sensors, Corwin says yes - and you?",
    );
    ev("financeApproval", "05-12", {}, ["", "henrike", "tobit", "9,600 approved."]);
    ev("order", "05-13", {}, [
      "",
      "tobit",
      "Veldhaus Electronics",
      "order PO 27-055: 3 climate sensors at 3,200.00",
    ]);
    note("05-19", "tobit", "Veldhaus Electronics", "27-055 - can you confirm please?");
    ev("supplierConfirm", "05-20", { promised: "06-11" }, [
      "",
      "Veldhaus Electronics",
      "tobit",
      "yes, 11 June",
    ]);
  },
);
pur(
  "p10",
  "running",
  {
    requester: "wim",
    item: "USB hubs",
    qty: 5,
    price: 34,
    supplier: "Veldhaus Electronics",
    po: "27-054",
  },
  ({ ev }) => {
    ev("request", "05-10", {}, [
      "",
      "wim",
      "tobit",
      "5 USB hubs with external supply, 34 each, cc 330",
    ]);
    ev("order", "05-11", {}, [
      "",
      "tobit",
      "Veldhaus Electronics",
      "order PO 27-054: 5 USB hubs at 34.00",
    ]);
    ev("delivery", "05-18", { good: 5 }, ["", "pavlo", "tobit", "5 usb hubs 27-054 ok"]);
    ev("invoice", "05-20", { no: "VE-5750", qty: 5, amount: 170 }, [
      "",
      "Veldhaus Electronics",
      "yusra",
      "invoice VE-5750",
      { attach: "invoice" },
    ]);
  },
);
pur(
  "p11",
  "running",
  {
    requester: "stellan",
    item: "belt rollers",
    qty: 20,
    price: 115,
    supplier: "Brightmoor Fasteners",
    po: "27-056",
  },
  ({ ev, note }) => {
    ev("request", "05-10", {}, [
      "",
      "stellan",
      "tobit",
      "20 belt rollers, 115 each, Brightmoor, cc 410",
      { cc: "renske" },
    ]);
    ev("headApproval", "05-11", {}, ["", "renske", "tobit", "needed yesterday, yes"]);
    ev("order", "05-12", {}, [
      "",
      "tobit",
      "Brightmoor Fasteners",
      "order PO 27-056: 20 belt rollers at 115.00",
    ]);
    ev("supplierConfirm", "05-14", { promised: "05-21" }, [
      "",
      "Brightmoor Fasteners",
      "tobit",
      "27-056 delivery 21 May",
    ]);
    note("05-26", "renske", "stellan", "line 2 stands still, where are the rollers");
  },
);
pur(
  "p12",
  "running",
  {
    requester: "fenno",
    item: "filter wheels",
    qty: 30,
    price: 76,
    supplier: "Corvane Labs",
    po: "27-057",
  },
  ({ ev, note, dev }) => {
    ev("request", "05-11", {}, [
      "",
      "fenno",
      "tobit",
      "30 filter wheels, 76 each, Corvane Labs, cost centre 220",
      { cc: "maud" },
    ]);
    ev("headApproval", "05-12", {}, ["", "maud", "tobit", "yes please"]);
    ev("order", "05-13", {}, [
      "",
      "tobit",
      "Corvane Labs",
      "order PO 27-057: 30 filter wheels at 76.00",
    ]);
    ev("supplierConfirm", "05-14", { promised: "05-24" }, [
      "",
      "Corvane Labs",
      "tobit",
      "27-057 on 24 May",
    ]);
    ev("delivery", "05-24", { good: 18 }, ["", "pavlo", "tobit", "27-057: 18 wheels. not 30"]);
    ev("rest", "05-25", { promised: "06-04" }, [
      "",
      "Corvane Labs",
      "tobit",
      "twelve wheels are still in coating, 4 June",
    ]);
    ev("invoice", "05-26", { no: "CL-2263", qty: 30, amount: 2280 }, [
      "",
      "Corvane Labs",
      "yusra",
      "invoice CL-2263 for 30 filter wheels",
      { attach: "invoice" },
    ]);
  },
);
pur(
  "p13",
  "running",
  {
    requester: "odile",
    item: "thermostatic baths",
    qty: 2,
    price: 1450,
    supplier: "Pellingworth Tools",
    po: null,
  },
  ({ ev, note }) => {
    ev("request", "05-19", {}, [
      "",
      "odile",
      "tobit",
      "2 thermostatic baths, 1,450 each, cost centre 510, a long reason why",
      { cc: "corwin" },
    ]);
    note("05-20", "tobit", "corwin", "2,900 for Odile's baths - ok?");
  },
);
pur(
  "p14",
  "running",
  {
    requester: "wim",
    item: "relay modules",
    qty: 15,
    price: 95,
    supplier: "Veldhaus Electronics",
    po: "27-058",
  },
  ({ ev, note }) => {
    ev("request", "05-17", {}, [
      "",
      "wim",
      "tobit",
      "15 relay modules RM-4, 95 each, cost centre 330",
      { cc: "brisa" },
    ]);
    ev("headApproval", "05-18", {}, ["", "brisa", "tobit", "go for it"]);
    ev("order", "05-19", {}, [
      "",
      "tobit",
      "Veldhaus Electronics",
      "order PO 27-058: 15 relay modules RM-4 at 95.00",
    ]);
  },
);
pur(
  "p15",
  "running",
  {
    requester: "fenno",
    item: "laser head",
    qty: 1,
    price: 7400,
    supplier: "Corvane Labs",
    po: null,
  },
  ({ ev, note }) => {
    ev("request", "05-18", {}, [
      "",
      "fenno",
      "tobit",
      "one laser head LH-3, 7,400, Corvane Labs, cost centre 220, the old one flickers",
      { cc: "maud", attach: "request form" },
    ]);
    ev("headApproval", "05-19", {}, [
      "05-25",
      "tobit",
      "henrike",
      "7,400 for a laser head in Optics - Maud told me yes in the canteen last week. your ok?",
    ]);
  },
);
pur(
  "p16",
  "running",
  {
    requester: "stellan",
    item: "rubber feet sets",
    qty: 50,
    price: 22,
    supplier: "Brightmoor Fasteners",
    po: "27-059",
  },
  ({ ev }) => {
    ev("request", "05-17", {}, [
      "",
      "stellan",
      "tobit",
      "50 sets of rubber feet, 22 each, cc 410",
      { cc: "renske" },
    ]);
    ev("headApproval", "05-18", {}, ["", "renske", "tobit", "fine"]);
    ev("order", "05-18 16:00", {}, [
      "",
      "tobit",
      "Brightmoor Fasteners",
      "order PO 27-059: 50 sets of rubber feet at 22.00",
    ]);
    ev("supplierConfirm", "05-19", { promised: "05-25" }, [
      "",
      "Brightmoor Fasteners",
      "tobit",
      "25 May for 27-059",
    ]);
    ev("delivery", "05-25", { good: 50 }, [
      "",
      "pavlo",
      "tobit",
      "50 bags rubber feet 27-059 complete",
    ]);
    ev("invoice", "05-26", { no: "BF-940", qty: 50, amount: 1112 }, [
      "",
      "Brightmoor Fasteners",
      "yusra",
      "invoice BF-940 over 1,112.00 for 50 sets",
      { attach: "invoice" },
    ]);
  },
);
pur(
  "p17",
  "running",
  {
    requester: "odile",
    item: "pressure gauges",
    qty: 10,
    price: 240,
    supplier: "Pellingworth Tools",
    po: "27-052",
  },
  ({ ev, note, dev }) => {
    ev("request", "05-10", {}, [
      "",
      "odile",
      "tobit",
      "10 pressure gauges, 240 each, Pellingworth, cost centre 510",
      { cc: "corwin" },
    ]);
    ev("headApproval", "05-10 17:00", {}, ["", "corwin", "tobit", "yes"]);
    ev("order", "05-11", {}, [
      "",
      "tobit",
      "Pellingworth Tools",
      "order PO 27-052: 10 pressure gauges at 240.00",
    ]);
    ev("supplierConfirm", "05-12", { promised: "05-19" }, [
      "",
      "Pellingworth Tools",
      "tobit",
      "19 May for the gauges",
    ]);
    ev("delivery", "05-19", { good: 6 }, ["", "pavlo", "odile", "your gauges are here, 6 pcs"]);
    ev("invoice", "05-20", { no: "PT-3420", qty: 10, amount: 2400 }, [
      "",
      "Pellingworth Tools",
      "yusra",
      "invoice PT-3420 for 10 gauges",
      { attach: "invoice" },
    ]);
    ev("payment", "05-27", { no: "PT-3420", amount: 2400 }, [
      "",
      "yusra",
      "tobit",
      "PT-3420 paid and 27-052 closed on my side",
    ]);
    dev(
      "05-27",
      "The invoice PT-3420 was paid in full (10 gauges) although only 6 had been received; the sheet calls the order closed while 4 gauges are missing.",
    );
    note("05-28", "odile", "tobit", "I still have only the six gauges, did another box come?", {
      x: "x5",
    });
  },
);
pur(
  "p18",
  "running",
  {
    requester: "fenno",
    item: "cleaning kits",
    qty: 25,
    price: 38,
    supplier: "Corvane Labs",
    po: null,
  },
  ({ ev }) => {
    ev("request", "05-27", {}, [
      "",
      "fenno",
      "tobit",
      "25 lens cleaning kits, 38 each, cost centre 220",
      { cc: "maud" },
    ]);
  },
);

writeFileSync(join(here, "cases.json"), JSON.stringify(cases, null, 1));
writeFileSync(join(here, "plan.json"), JSON.stringify(plan, null, 1));
const n = (f) => cases.filter(f).length;
console.log(
  `${cases.length} cases (${n((c) => c.set === "history")} closed, ${n((c) => c.set === "running")} running), ${plan.length} artefacts planned`,
);
for (const c of cases)
  for (const e of c.events)
    for (const r of e.reports)
      if (r.at < e.at.slice(0, 10))
        console.log("reported before it happened", c.id, e.item, e.at, r.at);
