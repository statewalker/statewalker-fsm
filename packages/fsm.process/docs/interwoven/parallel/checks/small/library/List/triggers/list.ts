import { answered, first } from "../lib/facts.ts";
import { LIGHT, light } from "../lib/conditions.ts";

/** The next entry of the list after the one I dealt with last. */
export const Idle = first(["changed", { watch: [...LIGHT, "var:saw", "var:upTo"], holds: (d) => {
  const next = light(d).list.find((x) => x.n > (d.get("var:upTo") ?? 0));
  return next && { upTo: next.n, saw: [...(d.get("var:saw") ?? []), next.v] };
} }]);
export const Busy = first(["done", answered("slow")], ["over", { watch: ["var:over"], holds: (d) => !!d.get("var:over") }]);
