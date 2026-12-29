import { addressConfirmed, addressOverdue, cancelled, cancelledAnew, courierSays, fortnightOver, goodsBack, orderCancelled, orderReturned, orderWritten } from "../lib/conditions.ts";
import { answered, type Condition, first } from "../lib/facts.ts";

const at = (place: string, c: Condition): Condition => ({
  watch: c.watch,
  holds: (d) => { const yes = c.holds(d); return yes ? { ...(yes === true ? {} : yes), place } : false; },
});
const back = (place: string): Condition => {
  const told = answered("mail");
  return { watch: [...told.watch, "var:place"], holds: (d) => told.holds(d) && d.get("var:place") === place && { toldTooLate: true } };
};
export const NoOrder = first(["written", orderWritten]);
export const AwaitAddress = first(["cancelled", cancelled], ["confirmed", addressConfirmed], ["overdue", addressOverdue]);
export const Book =first(["booked", answered("book", (a) => ({ parcel: a.parcel }))]);
export const Booked = first(
  ["undeliverable", courierSays("undeliverable")], ["goodsBack", goodsBack], ["delivered", courierSays("delivered")],
  ["collected", courierSays("collected")], ["cancelled", at("Booked", cancelledAnew)],
);
export const Recall = first(["recalled", answered("recall", (a) => a.ok)], ["refused", answered("recall", (a) => !a.ok)]);
export const TellOnItsWay = first(["told", answered("mail")]);
export const Collected = first(
  ["undeliverable", courierSays("undeliverable")], ["goodsBack", goodsBack], ["delivered", courierSays("delivered")], ["cancelled", at("Collected", cancelledAnew)],
);
export const Delivered = first(["goodsBack", goodsBack], ["fortnightOver", fortnightOver], ["cancelled", at("Delivered", cancelledAnew)]);
export const Kept = first(["goodsBack", goodsBack], ["cancelled", at("Kept", cancelledAnew)]);
export const TellTooLate = first(["toldBooked", back("Booked")], ["toldCollected", back("Collected")], ["toldDelivered", back("Delivered")], ["toldKept", back("Kept")]);
export const RefuseReturn = first(["told", answered("mail")]);
export const Recalled = first(["orderCancelled", orderCancelled]);
export const Failed = first(["orderReturned", orderReturned]);
