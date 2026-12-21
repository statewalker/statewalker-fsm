import type { StateChart } from "../types/StateChart.js";
import { escapeHtml } from "../utils/escapeHtml.js";
import { buildStatechartSvg } from "./buildStatechartSvg.js";

export function buildStatechartsPanel({
  statechart,
  newId,
  println,
  initialStateKey,
  finalStateKey,
  leafPanel,
}: {
  statechart: StateChart;
  newId: (prefix: string) => string;
  println: (str: string) => void;
  /** @deprecated The key recorded on the chart when it was built is used. */
  initialStateKey?: string;
  /** @deprecated The key recorded on the chart when it was built is used. */
  finalStateKey?: string;
  /**
   * A leaf state (no sub-states, so no chart) gets no panel, which would be empty; return
   * true to draw one anyway, e.g. for a leaf whose panel will show a description. The root
   * always gets a panel.
   */
  leafPanel?: (statechart: StateChart) => boolean;
}): void {
  render(statechart, println, true);

  function render(statechart: StateChart, println: (str: string) => void, root = false) {
    const leaf = !statechart.nodes.length && !statechart.children?.length;
    if (leaf && !root && !leafPanel?.(statechart)) return;
    println(`  <details class="state-details" data-state-id="${escapeHtml(statechart.id)}">`);
    println(
      `    <summary class="state-details__label">${escapeHtml(statechart.text ?? statechart.state)}</summary>`,
    );
    println(`    <div class="state-details__content">`);
    const printChildren = (str: string) => println(`    ${str}`);
    if (statechart.nodes.length) {
      println(`      <div class="state-details__chart">`);
      buildStatechartSvg({
        graph: statechart,
        newId,
        println: printChildren,
        initialStateKey,
        finalStateKey,
      });
      println(`    </div>`);
    }
    // Empty, so `:empty` hides it until a description is set.
    println(`    <div class="state-details__description"></div>`);
    for (const child of statechart.children || []) {
      render(child, printChildren);
    }
    println(`    </div>`);
    println(`  </details>`);
  }
}
