// What the debugger can open, and where the page keeps it: a run or a process definition, in the
// address's hash (`#run=<id>` or `#process=<name>`, with `&layout=tabs`). Read and written only
// here.
import type { DebuggerTarget } from "@statewalker/fsm-process.core";

export type Layout = "f" | "tabs";

export type Place = { target?: DebuggerTarget; layout: Layout };

export function readPlace(hash: string): Place {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const run = params.get("run");
  const process = params.get("process");
  const layout: Layout = params.get("layout") === "tabs" ? "tabs" : "f";
  const target: DebuggerTarget | undefined = run ? { run } : process ? { process } : undefined;
  return { ...(target ? { target } : {}), layout };
}

export function writePlace(place: Place): string {
  const params = new URLSearchParams();
  if (place.target && "run" in place.target) params.set("run", place.target.run);
  else if (place.target) params.set("process", place.target.process);
  if (place.layout !== "f") params.set("layout", place.layout);
  return `#${params}`;
}

/** The select's value for a target, and back. */
export const targetValue = (t: DebuggerTarget | undefined) =>
  !t ? "" : "run" in t ? `run:${t.run}` : `process:${t.process}`;

export function targetOf(value: string): DebuggerTarget | undefined {
  if (value.startsWith("run:")) return { run: value.slice(4) };
  if (value.startsWith("process:")) return { process: value.slice(8) };
  return undefined;
}
