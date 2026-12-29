import { invitationDue, meetingCalled, meetingClosed, meetingOpened, motionsLeft, motionsSorted } from "../lib/conditions.ts";
import { answered, first, inOrder } from "../lib/facts.ts";

export const Quiet = first(["called", meetingCalled]);
export const Called = first(["invitationDue", invitationDue]);
export const Sorting = first(["sorted", motionsSorted]);
export const Agenda = first(["made", answered("agenda")]);
export const Invited = inOrder(["meetingOpened", meetingOpened]);
export const First = inOrder(["meetingClosed", meetingClosed()]);
export const Counting = first(["someLeft", motionsLeft(true)], ["noneLeft", motionsLeft(false)]);
export const Between = inOrder(["meetingOpened", meetingOpened]);
export const Second = inOrder(["meetingClosed", meetingClosed()]);
export const Over = first(["over", { watch: ["var:held"], holds: () => false }]);
