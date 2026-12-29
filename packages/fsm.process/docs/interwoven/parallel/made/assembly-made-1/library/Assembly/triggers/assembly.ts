import { actAnswered, assemblyDue, documentMade, madeNoted } from "../lib/conditions.ts";
import { first } from "../lib/facts.ts";

export const Following = first(["due", assemblyDue]);
export const Acting = first(["made", documentMade], ["done", actAnswered]);
export const Noting = first(["noted", madeNoted]);
