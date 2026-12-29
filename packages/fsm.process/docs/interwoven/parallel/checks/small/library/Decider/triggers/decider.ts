import { first } from "../lib/facts.ts";
import { go, raceIs } from "../lib/conditions.ts";
const never = { watch: ["shared:/light.json"], holds: () => false };
export const Wait = first(["go", go]);
export const Decide = first(["won", raceIs(true)], ["lost", raceIs(false)]);
export const Won = first(["never", never]);
export const Lost = first(["never", never]);
