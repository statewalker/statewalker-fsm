// The agent states' stand-ins: the fixed player (lib/standins.ts, a copy of the skill's scripts/standins.ts) plays scripted/standins.json.
import { play } from "../lib/standins.ts";
export const Review = play("Review");
export const Judge = play("Judge");
export const FixFindings = play("FixFindings");
