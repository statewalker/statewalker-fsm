import { subscribe } from "@statewalker/fsm.process/triggers";
import { answered, first } from "../lib/facts.ts";
import { LIGHT, light } from "../lib/conditions.ts";

/** The engine's own cursor: the value changed since this visit began. */
export const Idle = subscribe({ watch: [...LIGHT, "var:saw"] }, {
  init: (d) => light(d).v,
  on: (d, seen) => {
    const v = light(d).v;
    return v === seen ? { seen } : { event: { event: "changed", assign: { saw: [...(d.get("var:saw") ?? []), v] } }, seen: v };
  },
});
export const Busy = first(["done", answered("slow")], ["over", { watch: ["var:over"], holds: (d) => !!d.get("var:over") }]);
