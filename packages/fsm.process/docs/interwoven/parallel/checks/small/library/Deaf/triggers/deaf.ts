import { type Condition, first, type View } from "../lib/facts.ts";
import { LIGHT, light } from "../lib/conditions.ts";
const saw = (v: string): Condition => ({ watch: LIGHT, holds: (d: View) => light(d).v === v });
export const A = first(["next", saw("one")]);
/** Names an event that no line of the chart takes from B. */
export const B = first(["red", saw("red")], ["next", saw("two")]);
export const C = first(["red", saw("red")]);
export const D = first(["never", { watch: LIGHT, holds: () => false }]);
