// The agent states' stand-ins: lib/standins.ts plays the rows of scripted/standins.json.
import { play } from "../lib/standins.ts";
export const Fetch = play("Fetch");
export const Explore = play("Explore");
export const Draft = play("Draft");
export const PublishIssues = play("PublishIssues");
