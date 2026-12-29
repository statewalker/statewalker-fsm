import { actAnswered, motionDue } from "../lib/conditions.ts";
import { first } from "../lib/facts.ts";

export const Following = first(["due", motionDue]);
export const Acting = first(["done", actAnswered]);
