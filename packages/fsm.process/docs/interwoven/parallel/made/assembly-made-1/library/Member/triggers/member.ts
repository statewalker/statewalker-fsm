import { actAnswered, memberDue, memberHasLeft } from "../lib/conditions.ts";
import { first } from "../lib/facts.ts";

export const Following = first(["gone", memberHasLeft], ["due", memberDue]);
export const Sending = first(["gone", memberHasLeft], ["done", actAnswered]);
