// Continuation (statewalker-root#664): a chart's root may list end events that continue the run
// as a new linked run, `"continue": ["more"]`, instead of growing one history without bound. The
// one owner of that chart key: its reading, its validation rule (C1) and the default id of a
// continuation. Decided on #664 (the human approved the recommended shape, 2026-12-10).
import type { ProcessState } from "./types.ts";

/** The chart key listing the root's end events that continue the run. */
const CONTINUE = "continue";

/** The end events of a chart's root that continue the run as a new linked run. */
export function continuingEvents(chart: ProcessState): string[] {
  const listed = chart[CONTINUE];
  return Array.isArray(listed) ? listed.filter((e): e is string => typeof e === "string") : [];
}

/** Whether the root ending with `event` continues the run. */
export const continuesOn = (chart: ProcessState, event: string): boolean =>
  continuingEvents(chart).includes(event);

/** The problems of a chart's continuation key: where, and why. */
export function continuationProblems(
  chart: ProcessState,
): Array<{ path: string[]; message: string }> {
  const out: Array<{ path: string[]; message: string }> = [];
  const listed = chart[CONTINUE];
  if (listed !== undefined) {
    if (!Array.isArray(listed) || listed.some((e) => typeof e !== "string" || !e)) {
      out.push({ path: [chart.key], message: "'continue' must be a list of end event names" });
    } else {
      const ends = new Set(
        (chart.transitions ?? []).filter(([, , to]) => to === "").map(([, event]) => event),
      );
      for (const event of listed as string[]) {
        if (!ends.has(event)) {
          out.push({
            path: [chart.key],
            message: `'continue' names "${event}", which ends no root transition (["…", "${event}", ""])`,
          });
        }
      }
    }
  }
  const walk = (state: ProcessState, path: string[]) => {
    for (const child of state.states ?? []) {
      if (typeof child !== "object" || child === null) continue;
      const here = [...path, child.key];
      if (child[CONTINUE] !== undefined) {
        out.push({ path: here, message: "'continue' belongs to the chart's root only" });
      }
      walk(child, here);
    }
  };
  walk(chart, [chart.key]);
  return out;
}

/**
 * The id of a run's continuation when the host gives none: `r` → `r.2`, and a continuation's
 * (`continued`) next generation, `r.2` → `r.3`.
 */
export function continuationId(run: string, continued: boolean): string {
  const m = continued ? /^(.*)\.([0-9]+)$/.exec(run) : null;
  return m ? `${m[1]}.${Number(m[2]) + 1}` : `${run}.2`;
}
