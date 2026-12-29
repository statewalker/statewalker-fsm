import { bookingIs } from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

// the same questions about the same fact as in Booking: that is all that keeps the two together
export const NotYet = first(["kept", bookingIs("kept")], ["given", bookingIs("given")]);
export const TellCook = first(["told", answered("mail")]);
