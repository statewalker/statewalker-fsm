// The agent states' stand-ins: rows of standins.json, played by lib/standins.ts.
import { play } from "../lib/standins.ts";

export const Merge = play("Merge");
export const WaitPublish = play("WaitPublish");
export const Confirm = play("Confirm");
export const AskHuman = play("AskHuman");
