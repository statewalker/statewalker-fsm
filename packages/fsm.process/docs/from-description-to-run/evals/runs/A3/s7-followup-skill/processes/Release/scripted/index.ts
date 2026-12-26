// The agent states' stand-ins: the fixed player (lib/standins.ts) plays scripted/standins.json.
import { play } from "../lib/standins.ts";
export const VersionPull = play("VersionPull");
export const MergeVersion = play("MergeVersion");
export const AwaitPublish = play("AwaitPublish");
export const TellHuman = play("TellHuman");
