import { corrected, fortnightOver, isClosing, laterMeetingClosed, motionsDealtWith, signed } from "../lib/conditions.ts";
import { answered, facts, first, inOrder, shared } from "../lib/facts.ts";

export const New = inOrder(["held", isClosing]);
export const Results = first(["known", motionsDealtWith]);
export const Make = first(["made", answered("document")]);
export const Ask = first(["asked", answered("task", (_, d) => ({ askedAt: d.now() }))]);
export const Unsigned = inOrder(["corrected", corrected], ["signed", signed], ["superseded", laterMeetingClosed], ["fortnightOver", fortnightOver]);
export const Signed = first(["noted", { watch: [...shared("minutes"), "var:held"], holds: (d) => !!facts(d, "minutes")[d.get("var:held")]?.signed }]);
