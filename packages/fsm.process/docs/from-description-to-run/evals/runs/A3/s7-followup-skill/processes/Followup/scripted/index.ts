// The agent states' stand-ins: the fixed player (lib/standins.ts) plays scripted/standins.json.
import { play } from "../lib/standins.ts";
export const Collect = play("Collect");
export const Prepare = play("Prepare");
export const Brief = play("Brief");
export const FileProblems = play("FileProblems");
export const Checkpoint = play("Checkpoint");
export const WriteNote = play("WriteNote");
export const CommitNote = play("CommitNote");
export const Flag = play("Flag");
