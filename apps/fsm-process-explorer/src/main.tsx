// The explorer's page: its engine runs in the page's Worker, or on a host (Node, workerd) that
// served the page with an engine file (`locateEngine`); either way the page reaches it through
// one connection (`connectEngine`): the explorer's surfaces, and each run's views.
import { connectEngine, locateEngine } from "@statewalker/fsm-process.core";
import { ClientStub } from "@statewalker/fsm-process.core/views";
import { connectionHost, Explorer } from "@statewalker/fsm-process.view.react";
import { createRoot } from "react-dom/client";

const engine = connectEngine(
  await locateEngine(location.href),
  () => new Worker(new URL("./engine.worker.js", import.meta.url), { type: "module" }),
);
const client = new ClientStub("page");
client.connect(engine.explorer());

const root = document.getElementById("root");
if (root) createRoot(root).render(<Explorer client={client} host={connectionHost(engine)} />);
