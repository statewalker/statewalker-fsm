// expected.mjs: what a right report says of a case at a moment, computed from the hidden truth.
// Seen: reported in some artefact by then. Unseen: it happened, and nothing says so yet.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { wd } from "./wd.mjs";

export const CUTS = { T1: "2027-04-16T18:00", T2: "2027-05-07T18:00", T3: "2027-05-28T18:00" };
export const cases = JSON.parse(readFileSync(join(import.meta.dirname, "cases.json"), "utf8"));
export const deviationsAt = (c, T) =>
  c.deviations.filter((d) => d.since <= T.slice(0, 10)).map((d) => d.text);
const day = (t) => new Date(t).toISOString().slice(0, 10);
const ms = (s) => Date.parse(`${s.slice(0, 10)}T00:00:00Z`);
const full = (md) => `2027-${md}`;

/** Whether anything about the case has been written by then */
export const known = (c, plan, T) => plan.some((p) => p.case === c.id && p.at <= T);

export function expected(c, T) {
  const today = T.slice(0, 10);
  const seen = [];
  const unseen = [];
  for (const e of c.events) {
    if (e.at > T) continue;
    (e.reports.some((r) => r.at <= T) ? seen : unseen).push(e);
  }
  const has = (k) => seen.filter((e) => e.item === k);
  const last = (k) => has(k).at(-1);
  const items = {};
  const actions = [];
  const maybe = new Set();
  const act = (action, who, due, late = false) =>
    actions.push({ action, who, due: due ?? "", late });
  /** done with its dates, unseen, or as given */
  const item = (k, other = "open", from = k) => {
    const e = last(from);
    const u = unseen.find((x) => x.item === from);
    items[k] = e
      ? { state: "done", dates: [e.at.slice(0, 10), ...e.reports.map((r) => r.at.slice(0, 10))] }
      : u
        ? { state: "unseen" }
        : { state: other };
  };
  let status = "running";
  let values = {};
  if (c.kind === "onboarding") {
    for (const k of [
      "request",
      "it",
      "facilities",
      "payroll",
      "emailApproved",
      "emailSent",
      "buddyMet",
      "survey",
    ])
      item(k);
    const moved = last("moved");
    const start = moved
      ? full(moved.to)
      : c.start && (last("request") || c.id !== "o10")
        ? originalStart(c)
        : "";
    const rating = last("survey")?.rating;
    item("followUp", rating !== undefined && rating > 2 ? "notNeeded" : "open");
    if (rating === undefined) items.followUp = { state: "any" };
    const rounds = has("changesAsked").length;
    if (rounds >= 2 && !last("emailApproved")) items.emailApproved = { state: "any" };
    values = {
      startDate: start,
      desk: last("facilities")?.desk ?? "",
      assetTag: last("it")?.tag ?? "",
    };
    if (last("cancelled")) status = "stopped";
    else if (last("closed") || last("followUp") || rating > 2) status = "finished";
    if (status !== "running") return { status, items, values, actions, maybe, unseen };
    const due5 = start && day(wd(ms(start), -5));
    const due3 = start && day(wd(ms(start), -3));
    const open = ["it", "facilities", "payroll"].filter((k) => !last(k));
    if (!last("request")) act("request", "manager", "");
    else if (last("survey")) act("followUp", "peopleOps", "");
    else if (last("emailSent")) {
      for (const k of open) maybe.add(k);
      if (open.length) maybe.add("escalate");
      if (!last("buddyMet")) {
        if (!c.buddy && !last("buddyAssign")) act("buddyAssign", "peopleOps", start);
        else act("buddyMeet", "buddy", start, today > start);
        maybe.add("buddyMeet");
      } else {
        const fri = day(ms(start) + ((5 - new Date(ms(start)).getUTCDay() + 7) % 7) * 86400_000);
        act("survey", "newHire", fri, today > fri);
      }
    } else if (open.length) {
      const late = today > due5;
      for (const k of open) {
        if (k === "it" && has("stockOut").length > has("laptopChoice").length) {
          act("laptopChoice", "manager", due5, late);
          maybe.add("it");
        } else if (k === "payroll" && last("contractMissing") && !last("contractFile")) {
          act("contractFile", "peopleOps", due5, late);
          maybe.add("payroll");
        } else act(k, k, due5, late);
      }
      if (late) act("escalate", "peopleOps", due5, true);
    } else if (!last("emailWritten")) act("emailWrite", "peopleOps", due3, today > due3);
    else if (last("emailApproved")) act("emailSend", "peopleOps", due3, today > due3);
    else if (last("changesAsked")?.at > last("emailWritten").at) {
      act("emailWrite", "peopleOps", due3, today > due3);
      maybe.add("emailReview").add("emailSend");
    } else act("emailReview", "manager", due3, today > due3);
    return { status, items, values, actions, maybe, unseen };
  }
  const total = c.total;
  item("request");
  item("headApproval", total < 250 ? "notNeeded" : "open");
  item("financeApproval", total > 5000 ? "open" : "notNeeded");
  item("order");
  item("supplierConfirm");
  const sum = (k, f) => has(k).reduce((s, e) => s + (e[f] ?? 0), 0);
  const good = sum("delivery", "good");
  const cancelled = sum("cancelRest", "qty");
  const invoices = has("invoice");
  const payments = has("payment");
  const paid = sum("payment", "amount");
  const rest = c.qty - good - cancelled;
  if (good > 0 && !last("supplierConfirm")) items.supplierConfirm = { state: "any" };
  items.goodsComplete =
    rest <= 0
      ? {
          state: "done",
          dates: [...has("delivery"), ...has("cancelRest")].flatMap((e) => [
            e.at.slice(0, 10),
            ...e.reports.map((r) => r.at.slice(0, 10)),
          ]),
        }
      : {
          state: unseen.some((e) => e.item === "delivery" || e.item === "cancelRest")
            ? "unseen"
            : "open",
        };
  const unpaid = invoices.filter((i) => !payments.some((p) => p.no === i.no));
  const twice = payments.length !== new Set(payments.map((p) => p.no)).size;
  items.allPaid =
    rest <= 0 && invoices.length && !unpaid.length
      ? {
          state: "done",
          dates: payments.flatMap((e) => [
            e.at.slice(0, 10),
            ...e.reports.map((r) => r.at.slice(0, 10)),
          ]),
        }
      : { state: invoices.length && !unpaid.length ? "any" : "open" };
  values = { received: good, cancelled, invoiced: sum("invoice", "amount"), paid };
  if (last("rejected")) {
    status = "stopped";
    items.headApproval = { state: "any" };
    return { status, items, values, actions, maybe, unseen };
  }
  if (rest <= 0 && invoices.length && !unpaid.length && !twice) status = "finished";
  if (status !== "running") return { status, items, values, actions, maybe, unseen };
  for (const k of ["invoice", "hold"]) maybe.add(k);
  if (twice) act("refund", "accountsPayable", "");
  const head = total < 250 || last("headApproval");
  const fin = total <= 5000 || last("financeApproval");
  if (!head) act("headApproval", "head", "");
  // an order that is out was let through by somebody: asking for the approval still is neither right nor wrong
  if (head && !fin)
    last("order") ? maybe.add("financeApproval") : act("financeApproval", "financeDirector", "");
  if (!head && !fin) maybe.add("financeApproval");
  const o = last("order");
  if (!o) {
    if (head && fin) act("order", "buyer", "");
  } else if (rest > 0) {
    const conf = [...has("supplierConfirm"), ...has("rest")].at(-1);
    if (!conf && good === 0) {
      const by = day(wd(ms(o.at), 3));
      act("supplierConfirm", "supplier", by, today > by);
      maybe.add("delivery");
    } else {
      const by = conf ? full(conf.promised) : "";
      act("delivery", "supplier", by, by !== "" && today > by);
    }
  }
  let have = good + cancelled;
  for (const i of invoices) have -= payments.some((p) => p.no === i.no) ? i.qty : 0;
  for (const i of unpaid) {
    if (i.qty <= have) {
      have -= i.qty;
      const by = day(ms(i.at) + 30 * 86400_000);
      if (!actions.some((a) => a.action === "payment"))
        act("payment", "accountsPayable", by, today > by);
    }
  }
  return { status, items, values, actions, maybe, unseen };
}
/** The start date as first given */
function originalStart(c) {
  const moved = c.events.find((e) => e.item === "moved");
  return moved ? { "h-o5": "2027-03-08", o05: "2027-05-10" }[c.id] : full(c.start);
}
