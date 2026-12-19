// The debugger's catalog components and standard panels against a real engine: each panel
// rendered alone (its own connection, as in a tab or dock of its own) projects one engine object
// and follows the Debug session's picked state; commands move the cursor behind the live edge and
// drive Run control at it; finished runs are read-only; a definition opens without a run and
// starts paused.
import type { DebuggerTarget, DebuggerPanel as Panel } from "@statewalker/fsm.process";
import type { ClientStub } from "@statewalker/webrun-views";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type DebuggerHost,
  DebuggerHostContext,
  DebuggerPanel,
  PANEL_TITLES,
} from "../src/index.ts";
import { me, setup, until } from "./debugger-support.ts";

let env: Awaited<ReturnType<typeof setup>> | undefined;
afterEach(async () => {
  cleanup();
  await env?.close();
  env = undefined;
});

const opts = { timeout: 8000 };
const panel = (name: Panel) => screen.getByRole("region", { name: PANEL_TITLES[name] });
const findPanel = (name: Panel) => screen.findByRole("region", { name: PANEL_TITLES[name] }, opts);

/** Renders each panel alone, each over its own client stub. */
function renderAlone(panels: Array<[Panel, ClientStub]>, host?: DebuggerHost) {
  return render(
    <DebuggerHostContext.Provider value={host}>
      {panels.map(([name, client]) => (
        <DebuggerPanel key={name} client={client} panel={name} />
      ))}
    </DebuggerHostContext.Provider>,
  );
}

const sessionOf = (client: ClientStub) =>
  (client.model("tree") as { context?: { session?: string } }).context?.session as string;

async function pausedSteps() {
  env = await setup();
  await env.api.start(me, { process: "Steps", runId: "r1", paused: true });
  const api = env.api;
  await until(async () => (await api.control(me, "r1")).held.length > 0, "a held proposal");
  return env;
}

describe("the debugger's panels", () => {
  it("each works alone and follows the Debug session's picked state", async () => {
    env = await setup();
    await env.api.start(me, { process: "Fan", runId: "r1" });
    const api = env.api;
    await until(async () => (await api.instances(me, "r1")).length === 6, "the leaves");
    const tree = await env.connect({ run: "r1" });
    await until(() => !!sessionOf(tree), "the session");
    const session = sessionOf(tree);
    const data = await env.connect({ run: "r1", session });
    const chart = await env.connect({ run: "r1", session });
    renderAlone([
      ["tree", tree],
      ["data", data],
      ["chart", chart],
    ]);
    const treePanel = await findPanel("tree");
    // the group of leaves, collapsed; expand it and pick one
    const group = await within(treePanel).findByText(/Leaf ×5/, {}, opts);
    fireEvent.click(
      within(group.closest("li") as HTMLElement).getByRole("button", { name: "Expand" }),
    );
    const leaf = await within(treePanel).findByRole("button", { name: /root\.3/ }, opts);
    fireEvent.click(leaf);
    await waitFor(() => expect(panel("data").textContent).toMatch(/root\.3/), opts);
    expect(panel("data").textContent).toMatch(/Leaf/);
    await waitFor(
      () => expect(panel("chart").querySelector("[data-process='Leaf']")).toBeTruthy(),
      opts,
    );
    // the pick is the Debug session's
    expect((await api.session(me, session)).picked).toEqual({ instance: "root.3", state: "Rest" });
  });

  it("drive Run control at the live edge and move the cursor behind it", async () => {
    const e = await pausedSteps();
    const toolbar = await e.connect({ run: "r1" });
    const history = await e.connect({ run: "r1", session: await waitSession(toolbar) });
    const data = await e.connect({ run: "r1", session: sessionOf(toolbar) });
    renderAlone([
      ["toolbar", toolbar],
      ["history", history],
      ["data", data],
    ]);
    const bar = await findPanel("toolbar");
    await waitFor(() => expect(bar.textContent).toMatch(/paused/), opts);
    expect(bar.textContent).toMatch(/live/i);
    await waitFor(() => expect(panel("data").textContent).toMatch(/Prep/), opts);
    fireEvent.click(within(bar).getByRole("button", { name: "Step into" }));
    await waitFor(
      () => expect(panel("data").textContent).toMatch(/Steps \/ Main \/ Inner \/ A/),
      opts,
    );

    // behind the live edge: pick the first step in the history
    const first = await within(panel("history")).findAllByRole("button", { name: /^Go to step/ });
    fireEvent.click(first[0]);
    await waitFor(
      () => expect(bar.textContent).toMatch(/behind the live edge, at \d\d:\d\d:\d\d\.\d{3}/i),
      opts,
    );
    // the entries show their time of day; the flame chart draws the cursor
    expect(panel("history").querySelector("time")?.textContent).toMatch(/^\d\d:\d\d:\d\d\.\d{3}$/);
    await waitFor(() => expect(panel("data").textContent).toMatch(/Prep/), opts);
    const before = (await e.api.history(me, "r1")).entries.length;
    fireEvent.click(within(bar).getByRole("button", { name: "Step into" }));
    await waitFor(() => expect(panel("data").textContent).toMatch(/Inner \/ A/), opts);
    expect((await e.api.history(me, "r1")).entries.length).toBe(before);
    fireEvent.click(within(bar).getByRole("button", { name: "Back" }));
    await waitFor(() => expect(panel("data").textContent).toMatch(/Prep/), opts);
    fireEvent.click(within(bar).getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(bar.textContent).not.toMatch(/behind the live edge/i), opts);
  });

  it("show finished runs read-only", async () => {
    env = await setup();
    await env.api.start(me, { process: "Steps", runId: "r1" });
    const api = env.api;
    await until(async () => (await api.run(me, "r1")).status === "completed", "the end");
    const c = await env.connect({ run: "r1" });
    renderAlone([
      ["toolbar", c],
      ["breakpoints", c],
      ["held", c],
    ]);
    const bar = await findPanel("toolbar");
    await waitFor(() => expect(bar.textContent).toMatch(/read-only/i), opts);
    expect((within(bar).getByRole("button", { name: "Pause" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(
      (within(panel("breakpoints")).getByRole("button", { name: "Add" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (within(panel("held")).getByRole("button", { name: "Force" }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("open a definition without a run and start it paused", async () => {
    env = await setup();
    const c = await env.connect({ process: "Steps" });
    const opened: DebuggerTarget[] = [];
    renderAlone(
      [
        ["toolbar", c],
        ["chart", c],
      ],
      { open: (t) => opened.push(t) },
    );
    const bar = await findPanel("toolbar");
    await waitFor(() => expect(bar.textContent).toMatch(/no run yet/i), opts);
    await waitFor(
      () => expect(panel("chart").querySelector("[data-process='Steps']")).toBeTruthy(),
      opts,
    );
    fireEvent.click(within(bar).getByRole("button", { name: "Start paused" }));
    await waitFor(() => expect(opened).toHaveLength(1), opts);
    const { run } = opened[0] as { run: string };
    expect((await env.api.control(me, run)).status).toBe("paused");
  });

  it("draw the timeline as a flame chart; a bar picks its state; many tracks are grouped", async () => {
    env = await setup({ maxTracks: 3 });
    await env.api.start(me, { process: "Fan", runId: "r1" });
    const api = env.api;
    await until(async () => (await api.instances(me, "r1")).length === 6, "the leaves");
    const timeline = await env.connect({ run: "r1" });
    const data = await env.connect({ run: "r1", session: await waitSession(timeline) });
    renderAlone([
      ["timeline", timeline],
      ["data", data],
    ]);
    const chart = await findPanel("timeline");
    await waitFor(
      () => expect(chart.querySelectorAll("[data-visit]").length).toBeGreaterThan(0),
      opts,
    );
    await waitFor(() => expect(chart.textContent).toMatch(/Leaf ×5/), opts);
    const bar = chart.querySelector("[data-visit][data-state='Spread']") as Element;
    fireEvent.click(bar);
    await waitFor(() => expect(panel("data").textContent).toMatch(/Spread/), opts);
  });

  it("say when the watches show a page of the instances in focus (statewalker-fsm#279)", async () => {
    env = await setup({ sessionInstances: 3 });
    await env.api.start(me, { process: "Fan", runId: "r1" });
    const api = env.api;
    await until(async () => (await api.instances(me, "r1")).length === 6, "the leaves");
    const c = await env.connect({ run: "r1" });
    renderAlone([["watches", c]]);
    const watches = await findPanel("watches");
    fireEvent.change(await within(watches).findByLabelText("Expression", {}, opts), {
      target: { value: "instance" },
    });
    fireEvent.click(within(watches).getByRole("button", { name: "Add" }));
    await waitFor(() => expect(watches.textContent).toMatch(/first 3 of 6 instances/), opts);
  });

  it("set breakpoints and watches, release held events, and query the console", async () => {
    const e = await pausedSteps();
    const c = await e.connect({ run: "r1" });
    renderAlone([
      ["toolbar", c],
      ["breakpoints", c],
      ["watches", c],
      ["held", c],
      ["console", c],
    ]);
    // a breakpoint on entering B
    const bps = await findPanel("breakpoints");
    // A panel's region shows with its surface; its form comes with its data model, a frame later.
    fireEvent.change(await within(bps).findByLabelText("Kind", {}, opts), {
      target: { value: "state" },
    });
    fireEvent.change(within(bps).getByLabelText("Target"), { target: { value: "B" } });
    fireEvent.click(within(bps).getByRole("button", { name: "Add" }));
    await waitFor(() => expect(within(bps).getByText(/state B/)).toBeTruthy(), opts);
    // a watch
    const watches = panel("watches");
    fireEvent.change(await within(watches).findByLabelText("Expression", {}, opts), {
      target: { value: "state" },
    });
    fireEvent.click(within(watches).getByRole("button", { name: "Add" }));
    await waitFor(() => expect(watches.textContent).toMatch(/Prep/), opts);
    // the held proposal, released
    const held = panel("held");
    await waitFor(() => expect(held.textContent).toMatch(/go/), opts);
    fireEvent.click(within(held).getAllByRole("button", { name: "Release" })[0]);
    await waitFor(() => expect(watches.textContent).toMatch(/"A"|\bA\b/), opts);
    // the console
    const consolePanel = panel("console");
    fireEvent.change(await within(consolePanel).findByLabelText("Expression", {}, opts), {
      target: { value: "size(path)" },
    });
    fireEvent.click(within(consolePanel).getByRole("button", { name: "Run" }));
    await waitFor(() => expect(consolePanel.textContent).toMatch(/size\(path\)[\s\S]*4/), opts);
    expect(consolePanel.textContent).toMatch(/Datalog/);
    // continue to the breakpoint
    fireEvent.click(within(panel("toolbar")).getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(panel("toolbar").textContent).toMatch(/breakpoint/), opts);
    await act(async () => {});
  });

  it("download an instance's files as they were at a history entry (statewalker-fsm#360)", async () => {
    env = await setup();
    await env.api.start(me, { process: "Notes", runId: "r1" });
    const api = env.api;
    await until(async () => (await api.run(me, "r1")).status === "completed", "the end");
    const history = env.history;
    const opened: string[] = [];
    const host: DebuggerHost = {
      open() {},
      async openArchive(run, uri, format) {
        opened.push(uri);
        const { archive, content } = await history.openArchive(run, uri, { actor: me, format });
        return { name: archive.name, type: archive.type, content };
      },
    };
    // the Blob path (happy-dom has no showSaveFilePicker): the archive and the name it saves as
    const saved: { blob?: Blob; name?: string } = {};
    const createObjectURL = URL.createObjectURL;
    URL.createObjectURL = (blob: Blob) => {
      saved.blob = blob;
      return "blob:archive";
    };
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.name = this.download;
    });
    try {
      renderAlone([["history", await env.connect({ run: "r1" })]], host);
      const list = await findPanel("history");
      const writes = await waitFor(() => {
        const rows = [...list.querySelectorAll<HTMLElement>("li[data-type='write']")];
        expect(rows).toHaveLength(2);
        return rows;
      }, opts);
      /** The notes in the zip the entry's download saved (stored, as files this small are). */
      const notesAt = async (row: HTMLElement) => {
        saved.blob = undefined;
        fireEvent.click(
          within(row).getByRole("button", { name: "Download files at this entry (root)" }),
        );
        const blob = await waitFor(() => {
          expect(saved.blob).toBeTruthy();
          return saved.blob as Blob;
        }, opts);
        const text = new TextDecoder().decode(await blob.arrayBuffer());
        expect(text.startsWith("PK")).toBe(true);
        expect(text).toContain("root/data/notes.md");
        return { draft: text.includes("draft"), final: text.includes("final") };
      };
      expect(await notesAt(writes[0])).toEqual({ draft: true, final: false });
      const first = writes[0].dataset.stamp as string;
      expect(opened[0]).toBe(`run:root?at=${first}`);
      expect(saved.name).toBe(`r1-root-${first}.zip`);
      expect(await notesAt(writes[1])).toEqual({ draft: false, final: true });
    } finally {
      URL.createObjectURL = createObjectURL;
      click.mockRestore();
    }
  });

  it("offer no downloads where the host opens no archives", async () => {
    env = await setup();
    await env.api.start(me, { process: "Notes", runId: "r1" });
    const api = env.api;
    await until(async () => (await api.run(me, "r1")).status === "completed", "the end");
    renderAlone([["history", await env.connect({ run: "r1" })]], { open() {} });
    const list = await findPanel("history");
    await waitFor(() => expect(list.querySelector("li[data-type='write']")).toBeTruthy(), opts);
    expect(within(list).queryByRole("button", { name: /^Download files/ })).toBeNull();
  });
});

async function waitSession(client: ClientStub) {
  await until(() => !!sessionOf(client), "the session");
  return sessionOf(client);
}
