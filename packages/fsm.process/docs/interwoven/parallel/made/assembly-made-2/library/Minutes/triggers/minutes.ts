import * as c from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Gathering = first(["known", c.minutesDoneAlready], ["nothing", c.nothingClosed], ["resultsIn", c.resultsIn]);
export const Making = first(["made", answered("minutes")]);
export const Asking = first(["asked", answered("sign", (_, d) => ({ askedAt: d.now() }))]);
// a correction said before the signature is made first: it has the lower number
export const Unsigned = c.oldest(["corrected", c.corrected], ["signed", c.signed], ["superseded", c.superseded], ["again", c.twoWeeksUnsigned]);
export const Signed = first(["written", c.minutesWritten]);
