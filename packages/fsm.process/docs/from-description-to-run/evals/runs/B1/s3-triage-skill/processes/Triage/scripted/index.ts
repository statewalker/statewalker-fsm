// The agent states' stand-ins: each plays its rows of standins.json (lib/standins.ts).
import { play } from "../lib/standins.ts";

export const Interpret = play("Interpret");
export const Survey = play("Survey");
export const ReadItem = play("ReadItem");
export const OpenTriage = play("OpenTriage");
export const Gather = play("Gather");
export const Verify = play("Verify");
export const Grill = play("Grill");
export const Draft = play("Draft");
export const Apply = play("Apply");
