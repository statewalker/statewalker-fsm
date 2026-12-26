// The agent states' stand-ins: the fixed player (lib/standins.ts) plays scripted/standins.json.
import { play } from "../lib/standins.ts";
export const Review = play("Review");
export const Judge = play("Judge");
export const Fix = play("Fix");
export const LeaveOpen = play("LeaveOpen");
