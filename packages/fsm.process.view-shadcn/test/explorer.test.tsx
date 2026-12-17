import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Explorer, type SaveFilePicker } from "../src/index.ts";
import { setup } from "./support.ts";

let env: Awaited<ReturnType<typeof setup>> | undefined;
afterEach(async () => {
  cleanup();
  await env?.close();
  env = undefined;
});

const opts = { timeout: 5000 };
const region = (name: string) => screen.getByRole("region", { name });

describe("the explorer", () => {
  it("starts a process from its generated form, opens the run, and answers its approval", async () => {
    env = await setup([new File(["Dear Ada"], "card.txt", { type: "text/plain" })]);
    render(<Explorer client={env.client} host={env.host} />);

    // the library, and its Start form generated from the parameter schema
    const start = await screen.findByRole("button", { name: "Start Greeting" }, opts);
    expect(screen.getByText("Greet someone, once approved.")).toBeTruthy();
    fireEvent.click(start);
    const name = (await screen.findByLabelText(/Name/, {}, opts)) as HTMLInputElement;
    fireEvent.change(name, { target: { value: "Ada" } });
    fireEvent.change(screen.getByLabelText(/Times/), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Loud" }));
    fireEvent.click(screen.getByRole("radio", { name: "dry" }));
    await waitFor(() => expect(env?.client.hasPending()).toBe(false), opts);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    // the run opens, process-centred, with its open request answerable
    const status = await screen.findByTestId("run-status", {}, opts);
    await waitFor(() => expect(status.textContent).toBe("running"), opts);
    const runs = await env.api.runs({ kind: "person", id: "me" });
    expect(runs).toHaveLength(1);
    const [root] = await env.api.instances({ kind: "person", id: "me" }, runs[0].run);
    expect(root.variables).toEqual({ name: "Ada", times: 2, loud: true, tone: "dry" });
    const process = screen.getByRole("tabpanel", { name: "Process" });
    await waitFor(
      () =>
        expect(within(process).getByLabelText("Active states").textContent).toMatch(
          /Approve: Approve the greeting\./,
        ),
      opts,
    );
    // the runs list shows the open request
    await waitFor(() => expect(region("Runs").textContent).toMatch(/Greet them\?/), opts);

    const requests = screen.getByRole("region", { name: "Requests" });
    const approve = await within(requests).findByRole("radio", { name: /approve/i }, opts);
    fireEvent.click(approve);
    await waitFor(() => expect(env?.client.hasPending()).toBe(false), opts);
    fireEvent.click(within(requests).getByRole("button", { name: "Submit" }));
    await waitFor(
      () => expect(within(process).getByLabelText("Active states").textContent).toMatch(/Collect/),
      opts,
    );

    // a files request: the picked file is uploaded over the run's connection and submitted
    fireEvent.click(await within(requests).findByRole("button", { name: /^Upload/ }, opts));
    await waitFor(
      () => expect(within(requests).getByRole("status").textContent).toMatch(/done/),
      opts,
    );
    fireEvent.click(within(requests).getByRole("button", { name: "Submit" }));
    await waitFor(
      () => expect(within(process).getByLabelText("Active states").textContent).toMatch(/Show/),
      opts,
    );
    const runId = (await env.api.runs({ kind: "person", id: "me" }))[0].run;
    const { entries } = await env.api.history({ kind: "person", id: "me" }, runId);
    const answer = entries.find((e) => e.type === "answer" && JSON.stringify(e).includes("card"));
    expect(JSON.stringify(answer)).toContain("run:root/inputs/card/card.txt");

    // a file the run shows opens in a sandboxed preview
    fireEvent.click(await within(requests).findByRole("button", { name: "Open" }, opts));
    const preview = await within(requests).findByRole("dialog", { name: /greeting\.md/ }, opts);
    const frame = await waitFor(() => {
      const f = preview.querySelector("iframe");
      expect(f).toBeTruthy();
      return f as HTMLIFrameElement;
    }, opts);
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.getAttribute("srcdoc")).toContain("<h1>Hello</h1>");
    fireEvent.click(within(requests).getByRole("button", { name: "Seen" }));
    await waitFor(
      () => expect(screen.getByTestId("run-status").textContent).toBe("completed"),
      opts,
    );

    // the instance's files download as one archive, made by the engine on the fly (#649)
    const saved: { blob: Blob; name: string }[] = [];
    const createObjectURL = URL.createObjectURL;
    const click = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = (blob: Blob) => {
      saved.push({ blob, name: "" });
      return "blob:archive";
    };
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      const last = saved[saved.length - 1];
      if (last) last.name = this.download;
    };
    try {
      const root = screen.getAllByTestId("instance-download")[0];
      fireEvent.click(within(root).getByRole("button", { name: "Download files (zip)" }));
      await waitFor(() => expect(saved[0]?.name).toBe(`${runId}-root.zip`), opts);
      const bytes = new Uint8Array(await saved[0].blob.arrayBuffer());
      expect(String.fromCharCode(bytes[0], bytes[1])).toBe("PK");
      const names = new TextDecoder().decode(bytes);
      expect(names).toContain("root/inputs/card/card.txt");
      expect(names).toContain("root/data/greeting.md");
    } finally {
      URL.createObjectURL = createObjectURL;
      HTMLAnchorElement.prototype.click = click;
    }

    // where the page has the File System Access API, the archive is written to the picked file
    // as it comes, and never gathered into a Blob (#359)
    const g = globalThis as { showSaveFilePicker?: SaveFilePicker };
    const picked: { name?: string; parts: Uint8Array[]; closed?: boolean } = { parts: [] };
    g.showSaveFilePicker = async ({ suggestedName }) => {
      picked.name = suggestedName;
      return {
        createWritable: async () => ({
          write: async (part: Uint8Array) => void picked.parts.push(part),
          close: async () => {
            picked.closed = true;
          },
          abort: async () => {},
        }),
      };
    };
    URL.createObjectURL = () => {
      throw new Error("the archive was gathered into a Blob");
    };
    try {
      const root = screen.getAllByTestId("instance-download")[0];
      fireEvent.click(within(root).getByRole("button", { name: "Download files (zip)" }));
      await waitFor(() => expect(picked.closed).toBe(true), opts);
      expect(picked.name).toBe(`${runId}-root.zip`);
      const bytes = new Uint8Array(await new Blob(picked.parts as BlobPart[]).arrayBuffer());
      expect(String.fromCharCode(bytes[0], bytes[1])).toBe("PK");
      expect(new TextDecoder().decode(bytes)).toContain("root/data/greeting.md");
    } finally {
      delete g.showSaveFilePicker;
      URL.createObjectURL = createObjectURL;
    }
  });

  it("shows a run's charts in the graph view, the active state highlighted", async () => {
    env = await setup();
    await env.api.start(
      { kind: "person", id: "me" },
      { process: "Greeting", runId: "g1", parameters: { name: "Ada", times: 1 } },
    );
    render(<Explorer client={env.client} host={env.host} />);
    fireEvent.click(await screen.findByRole("button", { name: "Open run g1" }, opts));
    await screen.findByTestId("run-status", {}, opts);
    fireEvent.click(screen.getByRole("tab", { name: "Graph" }));
    const graph = screen.getByRole("tabpanel", { name: "Graph" });
    await waitFor(() => expect(graph.querySelector("svg")).toBeTruthy(), opts);
    expect(graph.querySelector("[data-path]")?.getAttribute("data-path")).toBe("Greeting/Approve");
    await act(async () => {
      await env?.api.terminate({ kind: "person", id: "me" }, "g1");
    });
  });
});
