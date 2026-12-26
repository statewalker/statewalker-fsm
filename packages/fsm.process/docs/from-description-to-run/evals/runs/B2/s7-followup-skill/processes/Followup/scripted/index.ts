// The agent states' stand-ins: rows of standins.json, played by lib/standins.ts.
import { play } from "../lib/standins.ts";

export const Collect = play("Collect");
export const Claim = play("Claim");
export const Checkpoint = play("Checkpoint");
export const WriteNote = play("WriteNote");
export const CommitNote = play("CommitNote");
export const UpdateTicket = play("UpdateTicket");
