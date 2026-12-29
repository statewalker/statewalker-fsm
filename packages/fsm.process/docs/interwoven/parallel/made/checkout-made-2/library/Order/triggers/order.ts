import {
  allSettled, basketIs, bought, boughtCancelled, both,cameBack, cameBackInTime, cameBackLate, cancelled, collected, delivered, fromIs, mailed, moneyIs,
  moneyOverdue, never, paid, paidAfterDrop, rejected, sendBackOver, undeliverable,
} from "../lib/conditions.ts";
import { answered, type Condition, first } from "../lib/facts.ts";

const set = (vars: Record<string, unknown>): Condition => ({ watch: [], holds: () => vars });
const tooLateFrom = (from: string) => both(cancelled, set({ from }));
const written = answered("write");
const askAgain: Condition = {
  watch: [...mailed("rejectedMail").watch, "var:k"],
  holds: (d) => mailed("rejectedMail").holds(d) && { k: d.get("var:k") + 1 },
};

export const Waiting = first(["gone", basketIs("gone")], ["cancelled", boughtCancelled], ["bought", bought]);

export const Unpaid = first(["paid", paid], ["cancelled", cancelled], ["overdue", moneyOverdue], ["rejected", rejected(false)], ["thirdRejected", rejected(true)]);
export const Rejected = first(["paid", paid], ["cancelled", cancelled], ["overdue", moneyOverdue], ["askAgain", askAgain]);
export const StopToCancel = first(["paid", paid], ["stopped", allSettled]);
export const CloseCancel = first(["paid", paid], ["closed", moneyIs("cancelled")]);
export const StopToDrop = first(["paid", paid], ["stopped", allSettled]);
export const CloseDrop = first(["paid", paid], ["closed", moneyIs("dropped")]);
export const FreeingDropped = first(["freed", answered("dropFree")]);
export const TellingDropped = first(["told", mailed("droppedMail")]);
export const Dropped = first(["paid", paidAfterDrop(false)], ["paidTooLate", paidAfterDrop(true)]);
export const Rehold = first(
  ["held", answered("rehold", (a) => a.ok && { hold: a.hold })],
  ["short", answered("rehold", (a) => !a.ok)],
);

export const Writing = first(["cancelled", both(written, cancelled)], ["written", answered("write", (a) => ({ order: a.order }))]);
export const Confirming = first(["cancelled", both(mailed("confirmedMail"), cancelled)], ["told", mailed("confirmedMail")]);
export const BookingCourier = first(["booked", answered("book", (a) => ({ parcel: a.parcel }))]);

export const Booked = first(
  ["returned", cameBack], ["undeliverable", undeliverable], ["delivered", delivered], ["collected", collected],
  ["cancelled", both(cancelled, set({ from: "booked" }))],
);
export const SendingOnWay = first(["told", mailed("onWayMail")]);
export const Collected = first(["returned", cameBack], ["undeliverable", undeliverable], ["delivered", delivered], ["cancelled", tooLateFrom("collected")]);
export const Delivered = first(["returned", cameBackInTime], ["kept", sendBackOver], ["cancelled", tooLateFrom("delivered")]);
export const Kept = first(["returned", cameBackInTime], ["returnedLate", cameBackLate], ["cancelled", tooLateFrom("kept")]);
export const TooLate = first(
  ["backBooked", both(mailed("lateMail"), fromIs("booked"))],
  ["backCollected", both(mailed("lateMail"), fromIs("collected"))],
  ["backDelivered", both(mailed("lateMail"), fromIs("delivered"))],
  ["backKept", both(mailed("lateMail"), fromIs("kept"))],
  ["backRefused", both(mailed("lateMail"), fromIs("refused"))],
);
export const Refusing = first(["told", mailed("refusedMail")]);

export const Recalling = first(
  ["recalled", answered("recall", (a) => a.ok)],
  ["tooLate", answered("recall", (a) => !a.ok && { from: "booked" })],
);
export const Refunding = first(["refunded", answered("cancelRefund")]);
export const Freeing = first(["freed", answered("cancelFree")]);
export const TellingCancelled = first(["told", mailed("cancelledMail")]);

// a refused refund means there was nothing of theirs to send back: no mail may say otherwise
export const GivingBack = first(["refunded", answered("backRefund", (a) => a.ok)], ["refused", answered("backRefund", (a) => !a.ok)]);
export const GivingBackQuietly = first(["refunded", answered("quietRefund")]);
export const TellingMoneyBack = first(["told", mailed("moneyBackMail")]);

export const Cancelled = first(["never", never]);
export const Returned = first(["never", never]);
export const Refused = first(["cancelled", tooLateFrom("refused")]);
