import * as c from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

const done = (...rules) => c.oldest(...rules.map(([event, condition]) => [event, c.written("motions", "motion", condition)]));

export const Received = c.oldest(
  ["known", c.motionKnownAlready],
  ["inTime", c.motionInTime],
  ["late", c.motionTooLate],
  ["makerGone", c.motionOfOneWhoLeft],
);
export const Drafted = done(
  ["supported", c.supported(false)],
  ["changed", c.changedByMaker],
  ["withdrawn", c.withdrawnByMaker(false)],
  ["makerLeft", c.makerLeft(null)],
  ["noted", c.otherMatter(false)],
  ["listed", c.invitedWithSupport],
  ["unsupported", c.invitedWithoutSupport],
);
export const SetAside = done(
  ["supported", c.supported(false)],
  ["takenOver", c.takenOver(false)],
  ["noted", c.otherMatter(false)],
  ["listed", c.invitedWithSupport],
  ["unsupported", c.invitedWithdrawnUnsupported],
);
export const Listed = done(
  ["supported", c.supported(true)],
  ["changed", c.changedInTime],
  ["tooLate", c.changedTooLate],
  ["withdrawn", c.withdrawnByMaker(true)],
  ["makerLeft", c.makerLeft("motion-withdrawn")],
  ["noted", c.otherMatter(true)],
  ["opened", c.nextMeetingOpens],
);
export const Redrawing = first(["drawn", answered("agenda", () => ({ tell: "agenda-changed" }))]);
export const Withdrawn = done(
  ["supported", c.supported(true)],
  ["takenOver", c.takenOver(true)],
  ["noted", c.otherMatter(true)],
  ["opened", c.nextMeetingOpens],
);
export const Sitting = done(
  ["supported", c.supported(true)],
  ["tooLate", c.changedDuringMeeting],
  ["makerLeft", c.makerLeft("motion-withdrawn")],
  ["noted", c.otherMatter(true)],
  ["decided", c.closedDecided],
  ["leftOver", c.closedLeftOver],
  ["lapsed", c.closedForGood],
);
export const Decided = done(["tooLate", c.changedDuringMeeting], ["noted", c.otherMatter(true)]);
export const Late = done(["written", undefined]);
export const LeftOut = done(["written", undefined]);
export const Dead = done(["written", undefined]);
