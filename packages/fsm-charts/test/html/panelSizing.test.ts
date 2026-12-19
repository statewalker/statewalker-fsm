import { buildStatechartCss, buildStatechartsPanel } from "../../src/html/index.js";
import type { FsmStateConfig } from "../../src/index.js";
import { describe, expect, it } from "../deps.js";
import { toStatechart, toStatechartsPanels } from "./toStatechartsPanels.js";

// statewalker-fsm#80: leaf panels, panel sizing and nested scroll boxes.

const machine: FsmStateConfig = {
  key: "Machine",
  transitions: [
    ["", "*", "Waiting"],
    ["Waiting", "go", "Check"],
    ["Check", "ok", "Waiting"],
  ],
  states: [
    {
      key: "Waiting",
      transitions: [
        ["", "*", "Welcome"],
        ["Welcome", "touch", "Options"],
      ],
      // A leaf: neither `states` nor `transitions`.
      states: [{ key: "Welcome" }],
    },
    // A leaf at the top level.
    { key: "Check" },
  ],
};

function panelKeys(html: string) {
  const ids = [...html.matchAll(/<details class="state-details" data-state-id="([^"]+)"/g)].map(
    (m) => m[1],
  );
  return ids;
}

function idOf(statechart: ReturnType<typeof toStatechart>["statechart"], key: string) {
  const find = (chart: typeof statechart): string | undefined =>
    chart.key === key ? chart.id : chart.children?.map(find).find(Boolean);
  return find(statechart);
}

describe("buildStatechartsPanel: leaf states", () => {
  it("draws no panel for a leaf state", () => {
    const { html, statechart } = toStatechartsPanels(machine);
    const ids = panelKeys(html);
    expect(ids).toContain(idOf(statechart, "Machine"));
    expect(ids).toContain(idOf(statechart, "Waiting"));
    expect(ids).not.toContain(idOf(statechart, "Welcome"));
    expect(ids).not.toContain(idOf(statechart, "Check"));
    expect(ids).toHaveLength(2);
  });

  it("draws a leaf's panel when `leafPanel` asks for it", () => {
    const { statechart, newId } = toStatechart(machine);
    const lines: string[] = [];
    buildStatechartsPanel({
      statechart,
      newId,
      println: (str) => lines.push(str),
      leafPanel: (chart) => chart.key === "Check",
    });
    const ids = panelKeys(lines.join("\n"));
    expect(ids).toContain(idOf(statechart, "Check"));
    expect(ids).not.toContain(idOf(statechart, "Welcome"));
  });

  it("draws the root panel even when the root is a leaf", () => {
    const { html } = toStatechartsPanels({ key: "Alone" });
    expect(panelKeys(html)).toHaveLength(1);
  });

  it("leaves the description container empty, so `:empty` hides it", () => {
    const { html } = toStatechartsPanels(machine);
    expect(html).toContain('<div class="state-details__description"></div>');
  });
});

describe("buildStatechartCss: panel sizing", () => {
  const css = buildStatechartCss({ prefix: ".main" });
  function rule(selector: string) {
    const start = css.indexOf(`${selector} {`);
    expect(start, `no rule for ${selector}`).toBeGreaterThanOrEqual(0);
    return css.slice(start, css.indexOf("}", start));
  }

  it("sizes each panel to its content, not to its container", () => {
    const panel = rule(".main .state-details");
    expect(panel).toMatch(/width: fit-content/);
    expect(panel).not.toMatch(/min-height/);
  });

  it("makes no panel or chart a scroll box of its own", () => {
    expect(css).not.toMatch(/overflow/);
    expect(css).not.toMatch(/max-width/);
  });

  it("lets a nested panel fill its parent", () => {
    expect(rule(".main .state-details .state-details")).toMatch(/width: auto/);
  });

  it("hides an empty description, so it adds no gap", () => {
    expect(rule(".main .state-details__description:empty")).toMatch(/display: none/);
  });
});
