import { iLeft, mailCameBack, somethingToTell } from "../lib/conditions.ts";
import { allAnswered, first } from "../lib/facts.ts";

export const Here = first(["left", iLeft], ["mailCameBack", mailCameBack], ["somethingToTell", somethingToTell]);
export const Tell = first(["left", iLeft], ["told", allAnswered("mail")]);
export const Telephone = first(["left", iLeft], ["told", allAnswered("mail")]);
