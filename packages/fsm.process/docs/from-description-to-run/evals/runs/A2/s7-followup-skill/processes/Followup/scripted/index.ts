// The agent states' stand-ins: the fixed player (lib/standins.ts) plays scripted/standins.json.
import { play } from "../lib/standins.ts";
export const Collect = play("Collect");
export const Prepare = play("Prepare");
export const Brief = play("Brief");
export const Claim = play("Claim");
export const MergeVersion = play("MergeVersion");
export const ConfirmPublish = play("ConfirmPublish");
export const PostWaiting = play("PostWaiting");
export const FileProblems = play("FileProblems");
export const Checkpoint = play("Checkpoint");
export const CloseRoot = play("CloseRoot");
