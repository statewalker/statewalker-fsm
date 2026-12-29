// view.mjs: a followed run → the report every side gives (../from-artefacts/report.mjs). The projection of each process
// is written by hand: which of its steps stands for which item and which next action.
import { ROUTES } from "./models.mjs";

/** The last time a step was answered. A fact the process had no place for still happened: it counts, and is a deviation too. */
const last = (r, step, ...events) => {
  const is = (s, e) =>
    (Array.isArray(step) ? step.includes(s) : s === step) && (!events.length || events.includes(e));
  const m = r.moves.findLast((x) => is(x.step, x.event));
  const f = r.unfit.findLast(
    (x) => is(x.step, x.answer) && x.reported >= (m?.fact?.reported ?? ""),
  );
  return f ? { step, event: f.answer, kind: "fact", fact: f } : m;
};
const HEAD = ["HeadDecide", "HeadReminded", "HeadOpen"];
const FINANCE = ["FinanceDecide", "FinanceReminded", "FinanceOpen"];
const num = (v) => Number(String(v ?? "").replace(/[^\d.-]/g, "")) || 0;
const plus = (date, days) =>
  new Date(Date.parse(date) + days * 86400_000).toISOString().slice(0, 10);
const workdays = (date, n) => {
  let d = date;
  for (let i = 0; i < n; ) {
    d = plus(d, 1);
    if (![0, 6].includes(new Date(d).getUTCDay())) i++;
  }
  return d;
};
/** A purchase in numbers: what the machine counted, and the facts it had no place for */
function goods(r) {
  const v = r.vars;
  const facts = [
    ...r.moves.filter((m) => m.fact).map((m) => ({ ...m.fact, step: m.step })),
    ...r.unfit,
  ];
  const of = (step, answer) => facts.filter((f) => f.step === step && f.answer === answer);
  const invoices = of("Invoice", "invoiceReceived");
  const payments = of("Pay", "invoicePaid");
  const late = r.unfit.filter(
    (f) => f.step === "GoodsIn" || (f.step === "LateRest" && f.answer === "restGivenUp"),
  );
  const add = (answer) =>
    late.filter((f) => f.answer === answer).reduce((s, f) => s + num(f.values.pieces), 0);
  const received = num(v.received) + add("goodsCounted");
  const rest = Math.max(0, num(v.ordered) - received - num(v.cancelled) - num(v.credited));
  const cancelled =
    num(v.cancelled) +
    num(v.credited) +
    Math.min(
      rest,
      add("creditGiven") +
        (late.some((f) => f.step === "LateRest") ? add("restGivenUp") || rest : 0),
    );
  const amountOf = (p) =>
    num(p.values.amount) ||
    num(invoices.find((i) => i.values.number === p.values.number)?.values.amount);
  const paidNumbers = payments.map((p) => p.values.number).filter(Boolean);
  const unpaid = invoices.filter(
    (i) =>
      !payments.some((p) =>
        p.values.number
          ? p.values.number === i.values.number
          : num(p.values.amount) === num(i.values.amount),
      ),
  );
  return {
    ordered: num(v.ordered),
    received,
    cancelled,
    rest: Math.max(0, num(v.ordered) - received - cancelled),
    invoices,
    payments,
    unpaid,
    invoiced: invoices.reduce((s, i) => s + num(i.values.amount), 0),
    paid: payments.reduce((s, p) => s + amountOf(p), 0),
    twice: paidNumbers.find((n, i) => paidNumbers.indexOf(n) !== i),
  };
}
const dayOf = (v) => (Number(v) > 0 ? new Date(Number(v)).toISOString().slice(0, 10) : "");
const item = (name, m, other = "open") =>
  m
    ? {
        item: name,
        state: "done",
        basis: m.kind === "fact" ? "evidence" : "assumed",
        date: m.fact?.happened ?? "",
        evidence: m.fact ? [m.fact.artefact] : [],
      }
    : { item: name, state: other, basis: "evidence", date: "", evidence: [] };

export const VIEWS = {
  purchase: {
    silent: ["AskRest", "MatchInvoice"],
    routes: ROUTES.purchase,
    /** The machine asks a person for sums it could work out: worked out here */
    assume(step, _event, v, f) {
      if (step === "GoodsIn") return { pieces: 0, damaged: 0 };
      if (step === "Pay" && f) return { paidOn: f.happened, reason: f.what };
      if (step === "Invoice" && f) return { date: f.happened };
      if (step === "SupplierConfirms") return { newTotal: 0 };
      if (step !== "MatchInvoice") return {};
      const unit = num(v.total) / (num(v.ordered) || 1);
      const off = Math.max(0, num(v.invoicePieces) - (num(v.received) - num(v.matched)));
      return {
        orderValue: num(v.invoicePieces) * unit,
        offPieces: off,
        offValue: Math.min(off * unit, num(v.invoicePieces) * unit),
      };
    },
    actions: {
      ...Object.fromEntries(HEAD.map((s) => [s, "headApproval"])),
      ...Object.fromEntries(FINANCE.map((s) => [s, "financeApproval"])),
      SendOrder: "order",
      SupplierConfirms: "supplierConfirm",
      ChaseDate: "supplierConfirm",
      AskRest: "delivery",
      LateRest: "restDecision",
      Invoice: "invoice",
      Pay: "payment",
    },
    /** GoodsIn is one state for three waits at once: the variables say which */
    more(r) {
      if (!r.open.some((o) => o.step === "GoodsIn")) return [];
      const g = goods(r);
      return [
        ...(g.rest > 0 ? ["delivery"] : []),
        ...(g.unpaid.some((i) => (r.vars.toPay ?? []).some((p) => p.number === i.values.number))
          ? ["payment"]
          : []),
      ];
    },
    due(v, r) {
      const order = last(r, "SendOrder", "orderSent")?.fact?.happened;
      const dates = [...r.moves.map((m) => m.fact), ...r.unfit]
        .filter((f) => f?.step === "SupplierConfirms" && f.values.promised)
        .sort((a, b) => a.reported.localeCompare(b.reported));
      const next = goods(r).unpaid.find((i) =>
        (v.toPay ?? []).some((p) => p.number === i.values.number),
      );
      return {
        supplierConfirm: order ? workdays(order, 3) : "",
        delivery: dates.at(-1)?.values.promised ?? v.promised ?? "",
        payment: next
          ? plus(/^\d{4}-\d\d-\d\d$/.test(next.values.date) ? next.values.date : next.happened, 30)
          : "",
      };
    },
    report(r) {
      const g = goods(r);
      const total = num(r.vars.total);
      const stopped =
        ["refused", "dropped"].includes(r.ended) ||
        (r.ended === "" && last(r, "WITHDRAW") !== undefined);
      const done = g.ordered > 0 && g.rest === 0;
      const paid = done && g.invoices.length > 0 && !g.unpaid.length;
      const ending = g.payments.at(-1);
      const goodsLast =
        last(r, "GoodsIn", "goodsCounted", "creditGiven") ?? last(r, "LateRest", "restGivenUp");
      return {
        status: stopped
          ? "stopped"
          : r.ended === "closed" || (paid && !g.twice)
            ? "finished"
            : "running",
        items: [
          item("request", last(r, "AskGoods", "requested")),
          item("headApproval", last(r, HEAD, "headApproved"), total < 250 ? "notNeeded" : "open"),
          item(
            "financeApproval",
            last(r, FINANCE, "financeApproved"),
            total > 5000 ? "open" : "notNeeded",
          ),
          item("order", last(r, "SendOrder", "orderSent")),
          item("supplierConfirm", last(r, "SupplierConfirms", "dateConfirmed")),
          item("goodsComplete", done ? goodsLast : undefined),
          item("allPaid", paid ? { kind: "fact", fact: ending } : undefined),
        ],
        values: {
          received: String(g.received),
          cancelled: String(g.cancelled),
          invoiced: String(g.invoiced),
          paid: String(g.paid),
        },
        ...(g.twice
          ? {
              extra: [{ action: "refund", due: "", late: false }],
              notes: [
                [
                  `Invoice ${g.twice} was paid twice.`,
                  ...g.payments.filter((p) => p.values.number === g.twice).map((p) => p.artefact),
                ],
              ],
            }
          : {}),
      };
    },
  },
  onboarding: {
    /** Steps nobody would report: the driver passes them by itself, and the view does not speak of them */
    silent: ["TellManager", "TellTeams", "ReturnRequest"],
    actions: {
      FillRequest: "request",
      CompleteRequest: "request",
      OrderLaptop: "it",
      WaitForStock: "it",
      PickLaptop: "laptopChoice",
      PrepareDesk: "facilities",
      RegisterContract: "payroll",
      AttachContract: "contractFile",
      Escalate: "escalate",
      WriteEmail: "emailWrite",
      ReviewEmail: "emailReview",
      WaitEmailDay: "emailSend",
      SendEmail: "emailSend",
      AssignBuddy: "buddyAssign",
      WaitDayOne: "buddyMeet",
      MeetBuddy: "buddyMeet",
      WaitWeekEnd: "survey",
      AnswerSurvey: "survey",
      FollowUp: "followUp",
    },
    due: (v) => ({
      emailWrite: dayOf(v.emailAt),
      emailReview: dayOf(v.emailAt),
      emailSend: dayOf(v.emailAt),
      buddyAssign: dayOf(v.dayOneAt),
      buddyMeet: dayOf(v.dayOneAt),
      survey: dayOf(v.weekEndAt),
    }),
    report(r) {
      const early = r.open.some((o) =>
        ["FillRequest", "ReturnRequest", "CompleteRequest"].includes(o.step),
      );
      const rating = Number(last(r, "AnswerSurvey", "surveyed")?.fact?.values.rating);
      const sent = last(r, "SendEmail", "sent");
      const value = (step, k) => last(r, step, "teamConfirmed")?.fact?.values[k] ?? "";
      return {
        status: r.ended === "complete" ? "finished" : r.ended ? "stopped" : "running",
        items: [
          item(
            "request",
            early
              ? undefined
              : (last(r, "CompleteRequest", "submitted") ?? last(r, "FillRequest", "submitted")),
          ),
          item("it", last(r, "OrderLaptop", "teamConfirmed")),
          item("facilities", last(r, "PrepareDesk", "teamConfirmed")),
          item("payroll", last(r, "RegisterContract", "teamConfirmed")),
          item(
            "emailApproved",
            last(r, "ReviewEmail", "emailApproved"),
            sent ? "notNeeded" : "open",
          ),
          item("emailSent", sent),
          item("buddyMet", last(r, "MeetBuddy", "met")),
          item("survey", last(r, "AnswerSurvey", "surveyed")),
          item("followUp", last(r, "FollowUp", "held"), rating > 2 ? "notNeeded" : "open"),
        ],
        values: {
          startDate:
            r.unfit.findLast((f) => f.step === "Escalate" && f.answer === "moved")?.values
              .newDate ??
            r.vars.startDate ??
            "",
          desk: value("PrepareDesk", "deskNumber"),
          assetTag: value("OrderLaptop", "assetTag"),
        },
      };
    },
  },
};

const short = (s) => s.replace(/\.$/, "");
export function report(kind, model, r, all, today) {
  const V = VIEWS[kind];
  const { extra = [], notes = [], ...base } = V.report(r, all);
  const steps = new Map(model.processes.flatMap((p) => p.steps.map((s) => [s.id, s])));
  const dues = V.due(r.vars, r);
  const waitingFor = [...extra];
  if (base.status === "running")
    for (const action of V.more?.(r) ?? [])
      waitingFor.push({
        action,
        due: dues[action] ?? "",
        late: (dues[action] ?? "") !== "" && dues[action] < today,
      });
  if (base.status === "running")
    for (const o of [...r.open, ...r.then]) {
      const action = V.actions[o.step];
      if (!action || waitingFor.some((w) => w.action === action)) continue;
      const due =
        dues[action] || o.due || (r.then.includes(o) ? (r.open.find((x) => x.due)?.due ?? "") : "");
      waitingFor.push({ action, due, late: due !== "" && due < today });
    }
  const deviations = [];
  const say = (what, ...evidence) => deviations.push({ what, evidence: evidence.filter(Boolean) });
  for (const n of notes) say(...n);
  for (const [i, m] of r.moves.entries()) {
    const s = steps.get(m.step);
    if (!s || V.silent.includes(m.step) || m.kind === "route") continue;
    const after = r.moves.slice(i + 1).find((x) => x.fact);
    if (m.kind === "assumed")
      say(
        `Nothing shows that this was done: ${short(s.description)}. It is only assumed, because later steps happened${after ? ` (${short(after.fact.what)})` : ""}.`,
        after?.fact.artefact,
      );
    else if (m.outOfOrder)
      say(
        `Out of order: "${short(m.fact.what)}" (${m.fact.happened}) came only after steps that should have waited for it.`,
        m.fact.artefact,
      );
    if (m.late && m.fact)
      say(
        `"${short(m.fact.what)}" came on ${m.fact.happened}, after its day (${m.late}), and what the process wants then was not seen: ${short(s.deadline?.description ?? "")}.`,
        m.fact.artefact,
      );
    if (m.early && after && s.kind === "form")
      say(
        `"${short(after.fact.what)}" (${after.fact.happened}) came before the process asks for it (${m.early}).`,
        after.fact.artefact,
      );
    if (m.late && m.kind === "time" && after && after === r.moves[i + 1])
      say(
        `"${short(after.fact.what)}" came on ${after.fact.happened}, later than its day (${m.late}).`,
        after.fact.artefact,
      );
  }
  for (const o of r.open)
    if (o.due && o.due < today && r.then.length && steps.get(o.step)?.deadline)
      say(
        `Late since ${o.due} and not answered: ${short(steps.get(o.step).description)}; the process now wants: ${r.then.map((t) => short(steps.get(t.step).description)).join(", ")}.`,
      );
  for (const f of r.unfit)
    if (!V.silent.includes(f.step))
      say(`Does not fit the process at this point: ${f.what}`, f.artefact);
  for (const f of all)
    if (f.standing.startsWith("contradicts")) say(`Contradicted: ${f.what}`, f.artefact);
  return { ...base, waitingFor, deviations };
}
