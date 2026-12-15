// The debugger at scale (statewalker-root#774), the same at CI size and at full size: its page
// opened on a run the scale harness built (`scale-0`), on a runtime holding it.
//   tree     a run with a tree of sub-processes: open its run tree's root and flame chart; then
//            expand the root's group of children
//   history  a run with a long history: open the history list's first entry; then a scroll to
//            its last, a step back (Go) to its first step, Live again
// Opening measures the page's heap too; each checks what it shows. Opening and the interactions
// are apart, so that CI runs each as a test of its own on one page (each within ~2 s).
import {
  type AppMeasure,
  pageHeap,
  timeTo,
} from "@statewalker/fsm-process-explorer/test/scale/measure.ts";
import type { Page } from "playwright";

type Options = { url: string; runtime: string; size: string; timeout: number };

/** The run the harness's seeds hold (its first run). */
const RUN = "scale-0";

const measureOf =
  (runtime: string, size: string) =>
  (what: string, kind: AppMeasure["kind"], value: number): AppMeasure => ({
    app: "debugger",
    runtime,
    what,
    size,
    kind,
    value,
  });

const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const runUrl = (url: string) => `${url}#run=${RUN}`;

/** Opens the run tree and the flame chart of a run with a tree of sub-processes. */
export async function openDebuggerTree(page: Page, options: Options): Promise<AppMeasure[]> {
  const { url, runtime, size, timeout } = options;
  const m = measureOf(runtime, size);
  const root = region(page, "Run tree").locator('[data-instance="root"]');
  const begin = performance.now();
  const first = await timeTo(() => page.goto(runUrl(url)), root, timeout);
  const flame = region(page, "Timeline").locator("[data-track], [data-group]").first();
  await flame.waitFor({ state: "attached", timeout });
  const chart = performance.now() - begin;
  return [
    m("run tree's root", "firstRenderMs", first),
    m("flame chart's first track", "firstRenderMs", chart),
    m("page heap, tree shown", "heapBytes", await pageHeap(page)),
  ];
}

/** On the open tree (openDebuggerTree): expands the root's group of `width` children. */
export async function expandDebuggerTree(
  page: Page,
  options: Options & { width: number },
): Promise<AppMeasure[]> {
  const { runtime, size, timeout, width } = options;
  const m = measureOf(runtime, size);
  const root = region(page, "Run tree").locator('[data-instance="root"]');
  const group = root.locator(":scope > ul > [data-group]").first();
  await group.waitFor({ state: "visible", timeout });
  const members = group.locator(":scope > ul > [data-instance]");
  const expand = await timeTo(
    () => group.getByRole("button", { name: "Expand" }).first().click(),
    members.first(),
    timeout,
  );
  const page100 = Math.min(width, 100);
  const shown = await members.count();
  if (shown !== page100) throw new Error(`the root's group shows ${shown} members, not ${page100}`);
  return [m("expand the root's children", "interactionMs", expand)];
}

/** Opens the history list (the Event log tab) of a run with a long history. */
export async function openDebuggerHistory(page: Page, options: Options): Promise<AppMeasure[]> {
  const { url, runtime, size, timeout } = options;
  const m = measureOf(runtime, size);
  const entries = region(page, "History").locator("li[data-stamp]");
  // In the default layout the history is the Event log tab beside the run tree.
  const first = await timeTo(
    async () => {
      await page.goto(runUrl(url));
      await page.getByRole("tab", { name: "Event log" }).click({ timeout });
    },
    entries.first(),
    timeout,
  );
  return [
    m("history's first entry", "firstRenderMs", first),
    m("page heap, history shown", "heapBytes", await pageHeap(page)),
  ];
}

/** On the open history (openDebuggerHistory): a scroll, a step back (Go) and Live again. */
export async function pageDebuggerHistory(page: Page, options: Options): Promise<AppMeasure[]> {
  const { runtime, size, timeout } = options;
  const m = measureOf(runtime, size);
  const history = region(page, "History");
  const entries = history.locator("li[data-stamp]");
  const scroll = await timeTo(
    () => entries.last().evaluate((li) => li.scrollIntoView({ block: "end" })),
    entries.last(),
    timeout,
  );
  // A step back: the cursor on the window's first step (the history reads from there).
  const step = history.locator('li[data-stamp][data-type="step"]').first();
  const stamp = await step.getAttribute("data-stamp");
  const back = await timeTo(
    () => step.getByRole("button", { name: /^Go to step/ }).click(),
    history.locator(`li[data-stamp][aria-current="step"][data-stamp="${stamp}"]`),
    timeout,
  );
  const again = await timeTo(
    () => history.getByRole("button", { name: "Live" }).click(),
    history.locator("button:disabled", { hasText: "Live" }),
    timeout,
  );
  return [
    m("scroll to the window's last entry", "interactionMs", scroll),
    m("step back (Go) in the history", "interactionMs", back),
    m("Live again", "interactionMs", again),
  ];
}
