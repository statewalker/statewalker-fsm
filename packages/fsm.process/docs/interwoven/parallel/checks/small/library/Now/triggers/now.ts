import { answered, first } from "../lib/facts.ts";
import { LIGHT, light } from "../lib/conditions.ts";

/** The value is not the one I dealt with last. */
export const Idle = first(["changed", { watch: [...LIGHT, "var:saw"], holds: (d) => {
  const saw = d.get("var:saw") ?? [];
  return light(d).v !== (saw.at(-1) ?? "off") && { saw: [...saw, light(d).v] };
} }]);
export const Busy = first(["done", answered("slow")], ["over", { watch: ["var:over"], holds: (d) => !!d.get("var:over") }]);
