import * as c from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Called = first(["known", c.meetingKnown], ["invite", c.timeToInvite]);
export const Drawing = first(["drawn", answered("agenda")]);
export const Inviting = first(["invited", c.assemblyWritten("invitation")]);
export const Invited = c.oldest(["opened", c.meetingOpened(1)], ["remind", c.timeToRemind]);
export const Reminding = first(["reminded", c.assemblyWritten("reminder")]);
export const Expected = first(["opened", c.meetingOpened(1)]);
export const Sitting = first(["left", c.meetingSettled(1, true)], ["finished", c.meetingSettled(1, false)]);
export const InvitingAgain = first(["invited", c.assemblyWritten("second")]);
export const Between = first(["opened", c.meetingOpened(2)]);
export const SittingAgain = first(["finished", c.meetingSettled(2, false)]);
export const Over = first(["written", c.assemblyWritten("over")]);
