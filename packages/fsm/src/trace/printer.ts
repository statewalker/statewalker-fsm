import type { FsmProcess } from "../core/fsm-process.ts";
import type { FsmProcessSync } from "../core/fsm-process-sync.ts";

/** Either engine — printers and tracers work with both. */
export type FsmAnyProcess = FsmProcess | FsmProcessSync;

/** A sink for trace output — anything shaped like `console.log`. */
export type Printer = (...args: unknown[]) => void;
/**
 * Tuning for a `Printer`.
 * - `prefix` — string prepended to every line (e.g. a process tag).
 * - `print` — the underlying sink (defaults to `console.log`).
 * - `lineNumbers` — prepend an incrementing `[n]` counter.
 */
export type PrinterConfig = {
  prefix?: string;
  print?: (...args: unknown[]) => void;
  lineNumbers?: boolean;
};

const printerStore = new WeakMap<FsmAnyProcess, Printer>();

/**
 * Build a `Printer` bound to `process` that indents each line by the current state
 * nesting depth (two spaces per level), so log output visually mirrors the state
 * tree — hierarchical indentation makes enter/exit traces readable at a glance.
 */
export function preparePrinter(
  process: FsmAnyProcess,
  { prefix = "", print = console.log, lineNumbers = false }: PrinterConfig,
): Printer {
  let lineCounter = 0;
  const shift = () => {
    let prefix = "";
    for (let s = process.state?.parent; s; s = s.parent) {
      prefix += "  ";
    }
    return prefix;
  };
  const getPrefix = lineNumbers ? () => `[${++lineCounter}]${shift()}` : shift;
  const printer = (...args: unknown[]) => print(prefix, getPrefix(), ...args);
  return printer;
}

/**
 * Attach a printer to `process` (stored in a weak map so it is GC'd with the
 * process). Handlers/tracers then reach it via {@link getProcessPrinter} /
 * {@link getPrinter} rather than threading a logger through every call.
 */
export function setProcessPrinter(process: FsmAnyProcess, config: PrinterConfig = {}) {
  const printer = preparePrinter(process, config);
  printerStore.set(process, printer);
}

/** The printer attached to `process`, or `console.log` if none was set. */
export function getProcessPrinter(process: FsmAnyProcess): Printer {
  return printerStore.get(process) || console.log;
}

/**
 * The printer for a state: its process's printer (see {@link getProcessPrinter}).
 * Printers are per process; to send one state's trace elsewhere, pass a `print`
 * sink to `setStateTracer`.
 */
export function getPrinter(state: { process: FsmAnyProcess }): Printer {
  return getProcessPrinter(state.process);
}
