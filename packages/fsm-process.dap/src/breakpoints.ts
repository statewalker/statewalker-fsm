// How DAP's breakpoints name the engine's (statewalker-root#646). A function breakpoint's name is
// `[<Process>/]<kind>:<name>`: `state:Review` stops on entering Review, `event:approved` before
// the event commits, `spawn:Child` after a spawn of Child (`spawn:` any spawn), `check:inputs`
// after a failed step check (`check:` any). A bare name is a state. A data breakpoint watches a
// variable of an instance's process; the exception filter `check` stops on any failed check.
import { type Breakpoint, type BreakpointKind, compileCel } from "@statewalker/fsm-process.core";

/** The kinds a function breakpoint's name may give, and the field each one fills. */
const NAMED = {
  state: "state",
  event: "event",
  spawn: "child",
  check: "check",
} as const satisfies Partial<Record<BreakpointKind, keyof Breakpoint>>;

/** The kinds whose name may be empty (any spawn, any failed check). */
const OPTIONAL_NAME = new Set<string>(["spawn", "check"]);

/** A breakpoint the adapter could not read: why, for the IDE to show. */
export type Unreadable = { message: string };

/** The engine breakpoint (without its id) a function breakpoint's name stands for. */
export function parseFunctionBreakpoint(name: string): Breakpoint | Unreadable {
  const text = name.trim();
  const slash = text.indexOf("/");
  const process = slash >= 0 ? text.slice(0, slash).trim() : undefined;
  const rest = slash >= 0 ? text.slice(slash + 1).trim() : text;
  const colon = rest.indexOf(":");
  const kind = colon >= 0 ? rest.slice(0, colon).trim() : "state";
  const value = colon >= 0 ? rest.slice(colon + 1).trim() : rest;
  if (process === "") return { message: `"${name}": no process before "/"` };
  if (!(kind in NAMED))
    return {
      message: `"${name}": unknown kind "${kind}"; use state:, event:, spawn: or check:`,
    };
  const field = NAMED[kind as keyof typeof NAMED];
  if (!value && !OPTIONAL_NAME.has(kind)) return { message: `"${name}": no ${kind} named` };
  return {
    kind: kind as BreakpointKind,
    ...(process ? { process } : {}),
    ...(value && value !== "*" ? { [field]: value } : {}),
  };
}

/** Why a condition or hit condition cannot be set, if it cannot (the engine's own rules). */
export function conditionProblem(condition?: string, hitCondition?: string): string | undefined {
  if (condition !== undefined && condition.trim() !== "") {
    try {
      compileCel(condition);
    } catch (error) {
      return `condition: ${(error as Error).message}`;
    }
  }
  if (hitCondition !== undefined && hitCondition.trim() !== "") {
    if (!/^\s*(==|>=|>|%)?\s*\d+\s*$/.test(hitCondition))
      return `hit condition "${hitCondition}": use n, == n, >= n, > n or % n`;
  }
  return undefined;
}

export const isUnreadable = (value: Breakpoint | Unreadable): value is Unreadable =>
  "message" in value;
