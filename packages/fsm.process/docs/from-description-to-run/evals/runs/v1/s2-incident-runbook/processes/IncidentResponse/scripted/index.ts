// The agent states' stand-ins: the fixed player (lib/standins.ts) plays scripted/standins.json. Written by Formalize.
import { play } from "../lib/standins.ts";
export const PageOnCall = play("PageOnCall");
export const PageBackup = play("PageBackup");
export const Diagnose = play("Diagnose");
export const Postmortem = play("Postmortem");
export const Escalate = play("Escalate");
