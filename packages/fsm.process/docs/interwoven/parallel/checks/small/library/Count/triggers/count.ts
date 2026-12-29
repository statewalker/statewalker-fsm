import { answered, first } from "../lib/facts.ts";
import { LIGHT, light } from "../lib/conditions.ts";

/** The number of the change is higher than the one I dealt with last. */
export const Idle = first(["changed", { watch: [...LIGHT, "var:saw", "var:upTo"], holds: (d) =>
  light(d).n > (d.get("var:upTo") ?? 0) && { upTo: light(d).n, saw: [...(d.get("var:saw") ?? []), light(d).v] } }]);
export const Busy = first(["done", answered("slow")], ["over", { watch: ["var:over"], holds: (d) => !!d.get("var:over") }]);
