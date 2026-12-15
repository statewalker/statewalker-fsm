// The explorer at scale (statewalker-root#774, paged since statewalker/statewalker-fsm#231): its
// page opened over a runtime holding `runs` runs; measures the first run row, the first page
// listed (the newest `RUNS_PAGE` runs, with how many there are), More (the next page) when there
// are more runs than a page, a scroll to the last row listed, and the page's heap. Checks the
// count of all runs and the rows of each page. The same at CI size and at full size.
import { RUNS_PAGE } from "@statewalker/fsm-process.core";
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
  const region = page.getByRole("region", { name: "Runs" });
  const rows = region.locator("tr[data-run]");
  const begin = performance.now();
  const first = await timeTo(() => page.goto(url), rows.first(), timeout);
  const shown = Math.min(runs, RUNS_PAGE);
  // The first page listed, and how many runs there are: the list may fill in after its first row.
  await region.getByText(`${shown} of ${runs} runs`).waitFor({ timeout });
  const listed = performance.now() - begin;
  const count = await rows.count();
  if (count !== shown) throw new Error(`the explorer lists ${count} runs, not a page of ${shown}`);
  const measures = [
    m("first run row", "firstRenderMs", first),
    m("first page listed", "firstRenderMs", listed),
  ];
  if (runs > RUNS_PAGE) {
    const more = Math.min(runs, 2 * RUNS_PAGE);
    const next = rows.nth(more - 1);
    measures.push(
      m(
        "More: the next page",
        "interactionMs",
        await timeTo(() => region.getByRole("button", { name: "More" }).click(), next, timeout),
      ),
    );
  }
  const scroll = await timeTo(
    () => rows.last().evaluate((row) => row.scrollIntoView({ block: "end" })),
    rows.last(),
    timeout,
  );
  measures.push(
    m("scroll to the last run listed", "interactionMs", scroll),
    m("page heap, runs listed", "heapBytes", await pageHeap(page)),
  );
  return measures;
}
