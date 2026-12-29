import {
  askedBeforeKnown, askedToClose, clickedInTime, clickedLate, linkMade, nothingOpen, orderedAnew, registered, registeredAnew, signedIn,
} from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Unknown = first(["registered", registered], ["signedIn", signedIn], ["closeAsked", askedBeforeKnown]);
export const Linking = first(["linked", linkMade]);
export const Unconfirmed = first(["signedIn", signedIn], ["clicked", clickedInTime], ["registered", registered], ["clickedLate", clickedLate]);
export const Confirmed = first(["registered", registered], ["closeAsked", askedToClose]);
export const Reminding = first(["told", answered("remindMail")]);
export const Closing = first(["orderedAnew", orderedAnew], ["registered", registered], ["nothingOpen", nothingOpen]);
export const RemindingWhileClosing = first(["told", answered("remindMail")]);
export const Erasing = first(["erased", answered("erase")]);
export const SayingGoodbye = first(["told", answered("byeMail")]);
export const Closed = first(["registered", registeredAnew]);
