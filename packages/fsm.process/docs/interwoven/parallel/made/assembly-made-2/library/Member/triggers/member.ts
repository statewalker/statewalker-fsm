import * as c from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Listening = first(
  ["left", c.memberLeft],
  ["invitation", c.invitationDue],
  ["proxyNews", c.proxyNews],
  ["motionNews", c.motionNews],
  ["reminder", c.reminderDue],
  ["secondInvitation", c.secondInvitationDue],
  ["minutes", c.firstMinutesDue],
  ["minutes", c.secondMinutesDue],
  ["taskNews", c.taskNews],
);
const sent = first(["left", c.memberLeft], ["sent", answered("letter")]);
export const Inviting = sent;
export const OfAMotion = sent;
export const Reminding = sent;
export const InvitingAgain = sent;
export const SendingMinutes = sent;
export const OfTheirProxy = sent;
export const OfTheirTask = sent;
