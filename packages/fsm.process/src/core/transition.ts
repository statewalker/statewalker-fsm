// The ops of a transition (statewalker-root#695): the exits and entries an event makes from an
// active path, worked out on a scratch machine of the same chart before the instance's own
// machine moves, so the commit can store them (exit-records.ts) before its first exit.
import { FsmProcess, type FsmState, STATUS_LEAF } from "@statewalker/fsm";
import type { ProcessState } from "../definitions/index.ts";
import type { TransitionOp } from "./exit-records.ts";

/**
 * What dispatching `event` from `path` (a path that ends on a leaf) does: its ops, in order, and
 * whether the machine is still alive after it (false: the instance ends).
 */
export async function planTransition(
  chart: ProcessState,
  path: string[],
  machineEvent: string | undefined,
  event: string,
): Promise<{ ops: TransitionOp[]; alive: boolean }> {
  const ops: TransitionOp[] = [];
  const scratch = new FsmProcess(chart);
  scratch.onStateCreate((state: FsmState) => {
    state.onEnter(() => {
      ops.push({ op: "enter", state: state.key });
    });
    state.onExit(() => {
      ops.push({ op: "exit", state: state.key });
    });
  });
  await scratch.restore({
    status: STATUS_LEAF,
    ...(machineEvent !== undefined ? { event: machineEvent } : {}),
    stack: path.map((key) => ({ key, data: {} })),
  });
  const alive = await scratch.dispatch(event);
  await scratch.whenIdle();
  return { ops, alive };
}

/** The ops of an unwinding (a cancel the chart does not handle, a terminate): every exit. */
export const unwindingOps = (path: string[]): TransitionOp[] =>
  [...path].reverse().map((state) => ({ op: "exit" as const, state }));

/**
 * The ops of a debugger's move from `from` to `path` (both paths from the root to a leaf): the
 * states below the path both share exit, leaf first, then those of `path` are entered. Moving
 * onto the active path restarts its leaf.
 */
export function moveOps(from: string[], path: string[]): TransitionOp[] {
  let common = 0;
  while (common < from.length && common < path.length && from[common] === path[common]) common++;
  common = Math.min(common, path.length - 1);
  return [
    ...from
      .slice(common)
      .reverse()
      .map((state) => ({ op: "exit" as const, state })),
    ...path.slice(common).map((state) => ({ op: "enter" as const, state })),
  ];
}
