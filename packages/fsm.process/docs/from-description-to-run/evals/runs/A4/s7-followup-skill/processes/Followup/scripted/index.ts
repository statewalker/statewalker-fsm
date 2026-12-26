// The agent states' stand-ins: the fixed player (lib/standins.ts, a copy of the skill's scripts/standins.ts) plays scripted/standins.json.
import { play } from "../lib/standins.ts";
export const Collect = play("Collect");
export const Prepare = play("Prepare");
export const MergeVersion = play("MergeVersion");
export const ConfirmVersions = play("ConfirmVersions");
export const CommentWaiting = play("CommentWaiting");
export const FileIssues = play("FileIssues");
export const Checkpoint = play("Checkpoint");
export const WriteNote = play("WriteNote");
export const FlagTicket = play("FlagTicket");
