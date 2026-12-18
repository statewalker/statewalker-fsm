// Every control of the debugger's panels comes from a shared component (statewalker-fsm#363): a
// definition's Start form, a paused run's panels filled, a grouped run. Moved here from the
// debugger app's end-to-end tests when the apps moved to statewalker-platform
// (statewalker/statewalker-fsm#470); the app's own layout (its tabs, its narrow page) went with it.
import { DEBUGGER_PANEL_NAMES } from "@statewalker/fsm.process";
import type { ClientStub } from "@statewalker/webrun-views";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { DebuggerPanel, PANEL_TITLES } from "../src/index.ts";
import { me, setup, until } from "./debugger-support.ts";

let env: Awaited<ReturnType<typeof setup>> | undefined;
afterEach(async () => {
  cleanup();
  await env?.close();
  env = undefined;
});

const opts = { timeout: 8000 };
const findPanel = (name: keyof typeof PANEL_TITLES) =>
  screen.findByRole("region", { name: PANEL_TITLES[name] }, opts);

/** The shared components' slots a control may carry: the catalog's (Button, TextField, the
 * ChoicePicker's radios and checkboxes, CheckBox) and the components added beside them (#363). */
const SHARED_SLOTS = [
  "button",
  "input",
  "textarea",
  "native-select",
  "checkbox",
  "radio-group-item",
  "tabs-trigger",
  "toggle-group-item",
  "resizable-handle",
];

/**
 * The page's controls that do not come from a shared component: every element a person can act
 * on (by tag or role), outside the charts (which keep their own SVG) and the hidden ones, whose
 * `data-slot` is not a shared component's. Described by tag, role, slot and accessible text.
 */
function foreignControls(): string[] {
  const controls = document.querySelectorAll(
    'button, input, select, textarea, a[href], [role="button"], [role="checkbox"], [role="radio"], [role="tab"], [role="combobox"], [role="switch"], [role="slider"], [role="menuitem"], [role="separator"][tabindex]',
  );
  return [...controls]
    .filter((el) => !el.closest('[data-slot="chart-frame"], [aria-hidden="true"]'))
    .filter((el) => !SHARED_SLOTS.includes(el.getAttribute("data-slot") ?? ""))
    .map(
      (el) =>
        `${el.tagName.toLowerCase()}[role=${el.getAttribute("role") ?? ""}][data-slot=${el.getAttribute("data-slot") ?? ""}] ${(el.textContent ?? el.getAttribute("aria-label") ?? "").trim().slice(0, 40)}`,
    );
}

/** Every panel of the debugger, over one connection. */
function renderAll(client: ClientStub) {
  return render(
    DEBUGGER_PANEL_NAMES.map((name) => <DebuggerPanel key={name} client={client} panel={name} />),
  );
}

it("builds every control from the shared components: a definition's Start form", async () => {
  env = await setup();
  renderAll(await env.connect({ process: "Hello" }));
  // Hello's parameters: a text, a boolean and a choice
  const bar = await findPanel("toolbar");
  await waitFor(() => expect(bar.textContent).toMatch(/no run yet/i), opts);
  await within(bar).findByRole("checkbox", { name: "Loud" }, opts);
  await within(bar).findByRole("combobox", { name: "Greeting" }, opts);
  expect(foreignControls()).toEqual([]);
});

it("builds every control from the shared components: a paused run's panels, filled", async () => {
  env = await setup();
  await env.api.start(me, { process: "Steps", runId: "r1", paused: true });
  const api = env.api;
  await until(async () => (await api.control(me, "r1")).held.length > 0, "a held proposal");
  renderAll(await env.connect({ run: "r1" }));
  const tree = await findPanel("tree");
  await waitFor(() => expect(tree.textContent).toMatch(/root/), opts);
  // a watch, a breakpoint and a query: their rows have controls of their own
  const watches = await findPanel("watches");
  fireEvent.change(await within(watches).findByLabelText("Expression", {}, opts), {
    target: { value: "state" },
  });
  fireEvent.click(within(watches).getByRole("button", { name: "Add" }));
  await within(watches).findByRole("button", { name: "Remove state" }, opts);
  const bps = await findPanel("breakpoints");
  fireEvent.change(await within(bps).findByLabelText("Target", {}, opts), {
    target: { value: "B" },
  });
  fireEvent.click(within(bps).getByRole("button", { name: "Add" }));
  await within(bps).findByRole("checkbox", {}, opts);
  const query = await findPanel("console");
  fireEvent.change(await within(query).findByLabelText("Expression", {}, opts), {
    target: { value: "size(path)" },
  });
  fireEvent.click(within(query).getByRole("button", { name: "Run" }));
  await waitFor(() => expect(query.textContent).toMatch(/size\(path\)/), opts);
  expect(foreignControls()).toEqual([]);
});

it("builds every control from the shared components: a grouped run", async () => {
  env = await setup({ count: 24, maxTracks: 3 });
  await env.api.start(me, { process: "Fan", runId: "r1" });
  const api = env.api;
  await until(async () => (await api.instances(me, "r1")).length === 25, "the leaves");
  renderAll(await env.connect({ run: "r1" }));
  const tree = await findPanel("tree");
  const group = await within(tree).findByText(/Leaf ×24/, {}, opts);
  fireEvent.click(
    within(group.closest("li") as HTMLElement).getByRole("button", { name: "Expand" }),
  );
  await waitFor(
    () => expect(tree.querySelectorAll("[data-group] [data-instance]").length).toBe(24),
    opts,
  );
  // the timeline (a window of the last entries) sums the leaves' tracks up in a group
  const timeline = await findPanel("timeline");
  await waitFor(() => expect(timeline.textContent).toMatch(/Leaf ×\d+ in Spread/), opts);
  expect(foreignControls()).toEqual([]);
});
