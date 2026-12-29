import { holderLeft, iLeft, proxyEnded, proxyGiven, proxyIs, proxyTakenBack } from "../lib/conditions.ts";
import { allAnswered, first, inOrder } from "../lib/facts.ts";

const told = allAnswered("mail");
export const None = inOrder(["given", proxyGiven], ["left", iLeft]);
export const Deciding = first(["accepted", proxyIs(true)], ["refused", proxyIs(false)]);
export const TellAccepted = first(["told", told]);
export const TellRefused = first(["holds", { watch: [...told.watch, ...proxyEnded.watch], holds: (d) => told.holds(d) && !!d.get("var:to") && !proxyEnded.holds(d) }], ["told", told]);
export const Held = inOrder(["given", proxyGiven], ["takenBack", proxyTakenBack], ["holderLeft", holderLeft], ["left", iLeft]);
export const TakeBack = first(["ended", proxyEnded]);
export const Void = first(["told", told]);
export const Leave = first(["ended", proxyEnded]);
