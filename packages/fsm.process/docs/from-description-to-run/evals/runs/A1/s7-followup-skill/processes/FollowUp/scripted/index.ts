// The agent states' stand-ins: the fixed player (lib/standins.ts, a copy of the skill's scripts/standins.ts) plays scripted/standins.json.
import { play } from "../lib/standins.ts";
export const Collect = play("Collect");
export const Claim = play("Claim");
export const Prepare = play("Prepare");
export const Brief = play("Brief");
export const Publish = play("Publish");
export const AskHuman = play("AskHuman");
export const Checkpoint = play("Checkpoint");
export const WriteNote = play("WriteNote");
export const PostNote = play("PostNote");
export const FlagTicket = play("FlagTicket");
