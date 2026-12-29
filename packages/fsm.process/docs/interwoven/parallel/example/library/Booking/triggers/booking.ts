import { bookingIs, guestCame, guestCancelled, quarterOver } from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Waiting = first(["came", guestCame], ["cancelled", guestCancelled], ["tooLate", quarterOver]);
export const Keep = first(["kept", bookingIs("kept")], ["given", bookingIs("given")]);
export const GiveAway = first(["given", bookingIs("given")], ["kept", bookingIs("kept")]);
export const Tell = first(["told", answered("mail")]); // answered("hold", (a) => a.ok && { hold: a.hold }) takes values from an answer
