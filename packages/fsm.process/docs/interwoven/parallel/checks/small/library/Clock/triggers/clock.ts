import { type Condition, first } from "../lib/facts.ts";
import { LIGHT, light } from "../lib/conditions.ts";
const DAY = 864e5;
const date = (d) => (typeof light(d).v === "number" ? light(d).v : undefined);
const at = (time: (d) => number): Condition => ({
  watch: ["clock", ...LIGHT, "var:times", "state:enteredAt"],
  holds: (d) => d.reached(time(d)) && { times: [...(d.get("var:times") ?? []), d.now()] },
});
export const Waiting = first(["twoDaysBefore", at((d) => date(d) - 2 * DAY)]);
export const Near = first(["begins", at((d) => date(d))]);
export const Closing = first(["closed", { watch: LIGHT, holds: (d) => light(d).v === "off" }], ["dayOver", at((d) => d.get("state:enteredAt") + DAY)]);
