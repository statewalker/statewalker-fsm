import {
  basketIs, cancelled, fourDaysOver, mayGo, newestRequestIs, newWish,
  orderCancelled, orderDropped, orderPaid, orderReturned, orderReviving,
} from "../lib/conditions.ts";
import { allAnswered, answered, facts, first, shared } from "../lib/facts.ts";

const gone = ["basketGone", basketIs("thrown")] as [string, ReturnType<typeof basketIs>];
const held = answered("hold", (a) => a.ok && { hold: a.hold });
const short = answered("hold", (a) => !a.ok && { missing: a.missing });

export const NotWished = first(gone, ["wished", newWish]);
export const Wished = first(gone, ["cancelled", cancelled], ["wished", newWish], ["goes", mayGo]);
export const Take = first(gone, ["taken", basketIs("taken")]);
export const Hold = first(["held", held], ["short", short]);
export const TellShort = first(["told", answered("mail")]);
export const GiveBack = first(["givenBack", { watch: [...shared("baskets"), "var:basket"], holds: (d) => !facts(d, "baskets")[d.get("var:basket")]?.is }]);
export const Paying = first(
  ["paid", orderPaid], ["cancelled", cancelled],
  ["rejected", newestRequestIs("rejected", false)], ["rejectedThrice", newestRequestIs("rejected", true)], ["tooLong", fourDaysOver],
);
export const LastCall = first(["paid", orderPaid], ["cancelled", cancelled], ["stopped", newestRequestIs("stopped")], ["rejected", newestRequestIs("rejected")]);
export const CallOff = first(["orderCancelled", orderCancelled], ["paid", orderPaid]);
export const Drop = first(["orderDropped", orderDropped], ["paid", orderPaid]);
export const Undo = first(["undone", allAnswered("free", "mail")]);
export const Write = first(["written", answered("write", (a) => ({ order: a.order }))]);
export const Confirm = first(["told", answered("mail")]);
export const Bought = first(["orderCancelled", orderCancelled], ["orderReturned", orderReturned]);
export const Over = first(["revives", { watch: [...orderReviving.watch, "var:holds"], holds: (d) => orderReviving.holds(d) && { holds: d.get("var:holds") + 1 } }]);
export const HoldAgain = first(["held", held], ["short", short]);
export const Revive = first(["paid", orderPaid]);
export const NoGoods = first(["orderDropped", orderDropped]);
