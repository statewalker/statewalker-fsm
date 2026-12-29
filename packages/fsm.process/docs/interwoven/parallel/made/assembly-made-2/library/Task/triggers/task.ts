import * as c from "../lib/conditions.ts";
import { answered, first } from "../lib/facts.ts";

export const Pending = first(["passed", c.motionPassed], ["never", c.motionNeverPassed]);
export const Passed = first(["gone", c.responsibleGone], ["signed", c.minutesSigned]);
export const Assigned = first(
  ["gone", c.written("tasks", "motion", c.responsibleGone)],
  ["done", c.written("tasks", "motion", c.taskDone)],
  ["overdue", c.written("tasks", "motion", c.sixtyDaysPassed)],
);
export const Overdue = first(
  ["gone", c.written("tasks", "motion", c.responsibleGone)],
  ["done", c.written("tasks", "motion", c.taskDone)],
);
export const Searching = first(["asked", answered("find")]);
