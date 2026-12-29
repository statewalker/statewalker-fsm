import { minutesSigned, motionFell, motionPassed, responsibleLeft, sixtyDaysOver, taskDone } from "../lib/conditions.ts";
import { allAnswered, first } from "../lib/facts.ts";

const told = first(["told", allAnswered("mail")]);
export const Waiting = first(["passed", motionPassed], ["fell", motionFell]);
export const Passed = first(["done", taskDone], ["responsibleLeft", responsibleLeft], ["minutesSigned", minutesSigned]);
export const TellResponsible = told;
export const Working = first(["done", taskDone], ["responsibleLeft", responsibleLeft], ["sixtyDaysOver", sixtyDaysOver]);
export const TellOverdue = told;
export const Overdue = first(["done", taskDone], ["responsibleLeft", responsibleLeft]);
export const FindOther = told;
