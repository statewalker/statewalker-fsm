// A restaurant takes bookings. said-guests: what the guests told us, written by Restaurant alone. bookings: what became of
// each: kept or given (away). A guest who comes and a table that is given away are decided against each other there.
import { type Condition, facts, shared, type View } from "./facts.ts";

const guest = (d: View) => d.get("var:guest");
const said = (d: View) => facts(d, "said-guests")[guest(d)] ?? {};
const SAID = [...shared("said-guests"), "var:guest"];
export const guestCame: Condition = { watch: SAID, holds: (d) => !!said(d).came };
export const guestCancelled: Condition = { watch: SAID, holds: (d) => !!said(d).cancelled };
export const quarterOver: Condition = { watch: ["clock", ...SAID], holds: (d) => d.reached(said(d).time + 15 * 6e4) };
export const bookingIs = (is: "kept" | "given"): Condition => ({
  watch: [...shared("bookings"), "var:guest"],
  holds: (d) => facts(d, "bookings")[guest(d)]?.is === is,
});
