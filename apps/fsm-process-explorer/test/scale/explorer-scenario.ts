// The explorer at scale (statewalker-root#774): its page opened over a runtime holding `runs`
// runs; measures the first run row, every run listed, a scroll to the last run, the page's heap.
// Checks that every run is listed. The same at CI size and at full size.
import type { Page } from "playwright";
import { type AppMeasure, pageHeap, timeTo } from "./measure.ts";

export async function explorerAtScale(
  page: Page,
  options: { url: string; runtime: string; runs: number; timeout: number },
): Promise<AppMeasure[]> {
  const { url, runtime, runs, timeout } = options;
  const size = `${runs} runs`;
  const m = (what: string, kind: AppMeasure["kind"], value: number): AppMeasure => ({
    app: "explorer",
    runtime,
    what,
    size,
    kind,
    value,
  });
  const rows = page.getByRole("region", { name: "Runs" }).locator("tr.fsm-run");
  const begin = performance.now();
  const first = await timeTo(() => page.goto(url), rows.first(), timeout);
  // Every run listed: the list may fill in after its first row.
  await rows.nth(runs - 1).waitFor({ state: "attached", timeout });
  const all = performance.now() - begin;
  const count = await rows.count();
  if (count !== runs) throw new Error(`the explorer lists ${count} runs of ${runs}`);
  const scroll = await timeTo(
    () => rows.last().evaluate((row) => row.scrollIntoView({ block: "end" })),
    rows.last(),
    timeout,
  );
  return [
    m("first run row", "firstRenderMs", first),
    m("every run listed", "firstRenderMs", all),
    m("scroll to the last run", "interactionMs", scroll),
    m("page heap, runs listed", "heapBytes", await pageHeap(page)),
  ];
}
