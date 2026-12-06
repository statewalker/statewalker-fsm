// Small helpers the triggers share. No engine import: only the contract's types.

import type { Changes, ProcessContext, TriggerEvent } from "../../../contract/context.ts";

/** Retry once through the self-loop (`retryEvent`), then give up (`giveUpEvent`). */
export function retryOr(
  ctx: ProcessContext,
  retryEvent: string,
  giveUpEvent: string,
  reason: string,
): TriggerEvent {
  return ctx.attempt < 2 ? { event: retryEvent, reason } : { event: giveUpEvent, reason };
}

/** Added or modified files matching a pattern (`*` within one segment). */
export function changedFiles(changes: Changes, pattern: string): string[] {
  const re = new RegExp(
    `^${pattern
      .split("*")
      .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
      .join("[^/]*")}$`,
  );
  return changes.files.filter((f) => f.change !== "removed" && re.test(f.path)).map((f) => f.path);
}

/** True when the file was written (added or modified) while the state's handlers ran. */
export function written(changes: Changes, path: string): boolean {
  return changes.files.some((f) => f.path === path && f.change !== "removed");
}
