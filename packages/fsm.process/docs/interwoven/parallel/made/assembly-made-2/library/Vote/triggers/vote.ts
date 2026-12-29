import * as c from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Called = first(["notUp", c.voteNotUp], ["quorum", c.openingWithQuorum], ["noQuorum", c.openingWithoutQuorum]);
export const Open = first(["abandoned", c.voteAbandoned], ["quorum", c.closingWithQuorum], ["noQuorum", c.closingWithoutQuorum]);
export const Counted = first(["written", c.resultWritten]);
export const Documenting = first(["made", answered("document")]);
export const Telling = first(["told", answered("result")]);
export const NoQuorumAtOpening = first(["told", answered("noQuorum")]);
export const NoQuorumAtClosing = NoQuorumAtOpening;
export const NoVote = first(["written", c.written("votes", "vote")]);
