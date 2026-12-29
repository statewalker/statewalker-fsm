import { basketIs, orderSold, threeDaysOver } from "../lib/conditions.ts";
import { first } from "../lib/facts.ts";

export const Open = first(["sold", orderSold], ["expires", threeDaysOver]);
export const ThrowAway = first(["thrown", basketIs("thrown")], ["taken", basketIs("taken")]);
