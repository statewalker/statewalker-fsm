// The test page of the end-to-end tests (test/e2e): the debugger's Run control and Timeline
// panels over the run in the URL (`#run=<id>`), the engine on the host that served the page
// (`locateEngine` reads its engine.json).
import { connectEngine, locateEngine } from "@statewalker/fsm.process";
import { ClientStub } from "@statewalker/webrun-views";
import { createRoot } from "react-dom/client";
import { DebuggerPanel } from "../../../src/index.ts";

const engine = connectEngine(await locateEngine(location.href), () => {
  throw new Error("the test page runs no engine of its own");
});
const run = new URLSearchParams(location.hash.slice(1)).get("run");
if (!run) throw new Error("no #run=<id> in the page's URL");
const client = new ClientStub("page");
client.connect(engine.debugger({ run }));

createRoot(document.getElementById("root") as HTMLElement).render(
  <main className="flex flex-col gap-3 p-3">
    <DebuggerPanel client={client} panel="toolbar" />
    <DebuggerPanel client={client} panel="timeline" />
  </main>,
);
