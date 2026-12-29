import { keyOf, moneyConfirmed, moneyGoesBack, moneyIsOurs, moneyMayRevive, moneyRejected, requestUnwanted, requestWanted } from "../lib/conditions.ts";
import { allAnswered, answered, facts, first, shared } from "../lib/facts.ts";

export const NotAsked = first(["wanted", requestWanted], ["unwanted", requestUnwanted]);
export const Ask = first(["asked", answered("ask", (a, d) => ({ payment: a.payment, askedAt: d.now() }))]);
export const Open = first(["confirmed", moneyConfirmed], ["unwanted", requestUnwanted], ["rejected", moneyRejected(false)], ["rejectedLast", moneyRejected(true)]);
export const TellRejected = first(["told", answered("mail")]);
export const Rejected = first(["confirmed", moneyConfirmed]);
export const Stop = first(["stopped", answered("stop", (a) => a.ok)], ["refused", answered("stop", (a, d) => !a.ok && { stopRefused: true, refusedAt: d.now() })]);
export const Stopped = first(["confirmed", moneyConfirmed]);
export const Money = first(["ours", moneyIsOurs], ["mayRevive", moneyMayRevive], ["goesBack", moneyGoesBack]);
export const Taken = first(["goesBack", moneyGoesBack]);
export const Refund = first(["refunded", allAnswered("refund", "mail")]);
export const Returned = first(["noted", { watch: [...shared("payments"), "var:basket", "var:nth"], holds: (d) => facts(d, "payments")[keyOf(d)]?.is === "returned" }]);
