import {
  ballotRefused, cameLate, isSupported, letterCame, makerLeft, makerWithdraws, meetingClosed, meetingOpened,
  motionNoted, takenOver, textChanged, voteClosed, voteOpened,
} from "../lib/conditions.ts";
import { allAnswered, type Condition, first, inOrder } from "../lib/facts.ts";

const told = first(["told", allAnswered("mail", "hall", "document")]);
const noted = first(["noted", motionNoted]);
/** The motion ends here, as `end`. */
const as = (end: string, c: Condition): Condition => ({ watch: c.watch, holds: (d) => {
  const found = c.holds(d);
  return !!found && { ...(found === true ? {} : found), end };
} });
const closed: [string, Condition][] = [["firstClosed", meetingClosed(1)], ["secondClosed", as("dead", meetingClosed(2))]];

export const New = inOrder(["late", as("late", cameLate(true))], ["inTime", cameLate(false)]);
export const TellLate = told;
export const Sent = inOrder(
  ["withdrawn", as("gone", makerWithdraws(true))], ["makerLeft", as("gone", makerLeft(true))],
  ["supported", isSupported(true)], ["unsupported", as("out", isSupported(false))], ["letter", letterCame("unsorted")],
);
export const TellUnsupported = told;
export const Listed = noted;
export const On = inOrder(
  ["changed", textChanged(true)], ["changedLate", textChanged(false)],
  ["withdrawn", makerWithdraws(false)], ["makerLeft", makerLeft(false)],
  ["voteOpened", voteOpened(true)], ["noQuorum", voteOpened(false)], ["ballotRefused", ballotRefused], ["letter", letterCame("agenda")], ...closed,
);
export const NewAgenda = first(["made", allAnswered("agenda")]);
export const Changed = noted;
export const TellTooLate = told;
export const Withdraw = noted;
export const Withdrawn = inOrder(["takenOver", takenOver], ["meetingOpened", as("dead", meetingOpened)], ["letter", letterCame("off")]);
export const TakeOver = noted;
export const Voting = inOrder(["ballotRefused", ballotRefused], ["closed", voteClosed(true)], ["noQuorum", voteClosed(false)], ["letter", letterCame("off")], ...closed);
export const RefuseBallot = told;
export const TellNoQuorum = told;
export const Result = told;
export const Refuse = told;
export const Carry = noted;
export const Rest = inOrder(["ballotRefused", ballotRefused], ["letter", letterCame("off")]);
export const RefuseLater = told;
export const LetterSent = noted;
export const LetterOn = noted;
export const LetterVoting = noted;
export const LetterWithdrawn = noted;
export const LetterRest = noted;
