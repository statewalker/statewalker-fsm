import * as c from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Cast = first(["known", c.ballotKnown], ["counted", c.ballotCounted], ["refused", c.ballotRefused], ["repeat", c.ballotRepeated]);
export const Counted = first(["written", c.ballotKnown]);
export const Repeated = Counted;
export const Refused = first(["told", answered("hall")]);
