import * as c from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Waiting = first(["left", c.memberLeft], ["returned", c.mailCameBack]);
export const Telephoning = first(["left", c.memberLeft], ["asked", answered("telephone")]);
