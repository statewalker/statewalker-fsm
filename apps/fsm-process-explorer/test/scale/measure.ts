// What the apps' scale tests measure in the page (statewalker-root#774), the same at CI size and
// at full size: the time to a first render, to an interaction's result, and the page's heap. The
// full runs judge them by `APP_SCALE_BUDGETS` (core/budgets.ts) and print one row per measure.
import { APP_SCALE_BUDGETS } from "@statewalker/fsm-process.core";
import type { Locator, Page } from "playwright";

/** One measure of an app at a size on a runtime. */
export type AppMeasure = {
  app: "explorer" | "debugger";
  runtime: string;
  /** What was measured, e.g. "first run row", "scroll to the last run". */
  what: string;
  /** The size it was measured at, e.g. "10000 runs". */
  size: string;
  kind: keyof typeof APP_SCALE_BUDGETS;
  value: number;
};

/** The page's used JavaScript heap (bytes), from Chromium's DevTools protocol. */
export async function pageHeap(page: Page): Promise<number> {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("HeapProfiler.collectGarbage");
    await cdp.send("Performance.enable");
    const { metrics } = await cdp.send("Performance.getMetrics");
    return metrics.find((m) => m.name === "JSHeapUsedSize")?.value ?? Number.NaN;
  } finally {
    await cdp.detach();
  }
}

/** The milliseconds from `act` until `shown` is visible (waiting up to `timeout`). */
export async function timeTo(
  act: () => Promise<unknown>,
  shown: Locator,
  timeout: number,
): Promise<number> {
  const begin = performance.now();
  await act();
  await shown.waitFor({ state: "visible", timeout });
  return performance.now() - begin;
}

/** Whether a measure is within its budget. */
export const withinBudget = (m: AppMeasure) => m.value <= APP_SCALE_BUDGETS[m.kind];

const shown = (m: AppMeasure) =>
  m.kind === "heapBytes" ? `${(m.value / 2 ** 20).toFixed(1)} MiB` : `${Math.round(m.value)} ms`;

/** A Markdown table row of a measure: app, runtime, what, size, value, budget, verdict. */
export function reportRow(m: AppMeasure): string {
  const budget = shown({ ...m, value: APP_SCALE_BUDGETS[m.kind] });
  return `| ${m.app} | ${m.runtime} | ${m.what} | ${m.size} | ${shown(m)} | ${budget} | ${withinBudget(m) ? "ok" : "**too slow**"} |`;
}
