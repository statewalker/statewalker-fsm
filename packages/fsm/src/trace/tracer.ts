import type { FsmState } from "../core/fsm-state.ts";
import type { FsmStateSync } from "../core/fsm-state-sync.ts";
import { type FsmAnyProcess, getPrinter, type Printer } from "./printer.ts";

/**
 * Trace every state of `process` (async or sync): as each state is created, attach
 * a state tracer — so you can watch the machine move as a readable stream of
 * enter/exit markers without editing any handler. Hooks `onStateCreate` and
 * delegates to {@link setStateTracer}; pass a `print` sink to override the process
 * printer.
 *
 * Returns a disposer that stops tracing altogether: it removes the `onStateCreate`
 * hook and the tracer of every state it set up that is still alive, so the active
 * stack goes quiet too. A state drops out of that set when it exits.
 */
export function setProcessTracer(process: FsmAnyProcess, print?: Printer): () => void {
  const live = new Set<() => void>();
  const removeCreateHook = process.onStateCreate((state: FsmState | FsmStateSync) => {
    const stopState = setStateTracer(state, print);
    live.add(stopState);
    // Registered after the tracer's own exit handler; exit handlers run in reverse
    // order, so this one runs first — and the closing tag still prints.
    state.onExit(() => {
      live.delete(stopState);
    });
  });
  return () => {
    removeCreateHook();
    for (const stopState of live) stopState();
    live.clear();
  };
}

/**
 * Trace one state's lifecycle: emit `<key event="…">` on enter and `</key>` on exit
 * (XML-like, so nested states read as nested tags). Uses the process printer
 * ({@link getPrinter}) when no `print` sink is given. The handlers are
 * synchronous, so they work with both `FsmState` and `FsmStateSync`.
 *
 * Returns a disposer that removes both handlers from the state.
 */
export function setStateTracer(state: FsmState | FsmStateSync, print?: Printer): () => void {
  const removeEnter = state.onEnter(() => {
    const printLine = print || getPrinter(state);
    printLine(`<${state.key} event="${state.process.event}">`);
  });
  const removeExit = state.onExit(() => {
    const printLine = print || getPrinter(state);
    printLine(`</${state.key}> <!-- event="${state.process.event}" -->`);
  });
  return () => {
    removeEnter();
    removeExit();
  };
}
