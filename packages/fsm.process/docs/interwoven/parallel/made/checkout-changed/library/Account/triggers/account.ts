import { clickedInTime, clickedLate, nothingOpen, registers, staysAfterAll, wantsToLeave } from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Nobody = first(["registers", registers]);
export const SendLink = first(["sent", answered("link", (_, d) => ({ tokenAt: d.now(), token: `${d.get("var:email")}#${d.get("var:link")}` }))]);
SendLink.watch.push("var:email", "var:link");
export const Unproven = first(["proves", clickedInTime], ["tooLate", clickedLate], ["registers", registers]);
export const Proven = first(["registers", registers], ["leaves", wantsToLeave]);
export const TellAlready = first(["told", answered("already")]);
export const Leaving = first(["stays", staysAfterAll], ["registers", registers], ["nothingOpen", nothingOpen]);
export const Erase = first(["erased", answered("erase", (_, d) => ({ erasedAt: d.now() }))]);
export const TellClosed = first(["told", answered("closed")]);
