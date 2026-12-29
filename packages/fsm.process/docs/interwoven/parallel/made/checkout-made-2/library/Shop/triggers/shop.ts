import { never } from "../lib/conditions.ts";
import { first } from "../lib/facts.ts";

export const Open = first(["shut", never]);
