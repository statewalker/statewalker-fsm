import { basketExpired, basketIs, held, mailed, never, readyToOrder, short, both } from "../lib/conditions.ts";
import { type Condition, first } from "../lib/facts.ts";

const forgotten: Condition = { watch: short.watch, holds: (d) => (short.holds(d) as { forgotten?: boolean })?.forgotten && short.holds(d) };

export const Shopping = first(["over", basketIs("gone")], ["bought", basketIs("bought")], ["expired", basketExpired], ["order", readyToOrder]);
export const Holding = first(["held", held], ["forgotten", forgotten], ["short", short]);
export const Short = first(["told", mailed("shortMail")]);
export const Forgotten = first(["noted", { watch: ["clock"], holds: () => true }]);
export const Closing = first(["bought", basketIs("bought")]);
export const ThrownAway = first(["gone", basketIs("gone")]);
export const Closed = first(["never", never]);
