// The agent states' stand-ins: the fixed player (lib/standins.ts, a copy of the skill's scripts/standins.ts) plays scripted/standins.json.
import { play } from "../lib/standins.ts";
export const FixIssue = play("FixIssue");
export const MergePr = play("MergePr");
export const MarkWaiting = play("MarkWaiting");
export const FindVersionPr = play("FindVersionPr");
