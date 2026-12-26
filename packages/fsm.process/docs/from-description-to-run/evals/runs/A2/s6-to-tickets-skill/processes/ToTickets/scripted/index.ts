// The agent states' stand-ins: the fixed player (lib/standins.ts, a copy of the skill's scripts/standins.ts) plays scripted/standins.json.
import { play } from "../lib/standins.ts";
export const Fetch = play("Fetch");
export const Explore = play("Explore");
export const Draft = play("Draft");
export const PublishIssues = play("PublishIssues");
