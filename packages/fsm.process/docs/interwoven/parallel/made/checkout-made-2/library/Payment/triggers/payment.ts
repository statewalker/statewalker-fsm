import { askedFor, basketIs, claimed, mailed, never, nothingAsked, notWanted, saidConfirmed, saidRejected, stopWanted, both } from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Idle = first(["gone", both(basketIs("gone"), nothingAsked)], ["notWanted", notWanted], ["asked", askedFor]);
export const Requesting = first(["requested", answered("request", (a) => ({ payment: a.payment }))]);
export const Open = first(["confirmed", saidConfirmed], ["rejected", saidRejected], ["stop", stopWanted]);
export const Stopping = first(
  ["confirmed", answered("stop", (a) => !a.ok && a.code === "already-confirmed")],
  ["stopped", answered("stop", (a) => a.ok)],
);
export const Rejected = first(["confirmed", saidConfirmed]);
export const Stopped = first(["confirmed", saidConfirmed]);
export const Claiming = first(["mine", claimed(true)], ["surplus", claimed(false)]);
export const Surplus = first(["refunded", answered("refund", (a) => a.ok)], ["refused", answered("refund", (a) => !a.ok)]);
export const TellingMoneyBack = first(["told", mailed("moneyBackMail")]);
export const Paying = first(["never", never]);
export const Refunded = first(["never", never]);
