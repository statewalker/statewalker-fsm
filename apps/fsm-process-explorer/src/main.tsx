// The explorer's page: its engine runs in the page's Worker, or on a host (Node, workerd) that
// served the page with an engine file (`locateEngine`); either way the page reaches it through
// one connection (`connectEngine`): the explorer's surfaces, and each run's views.
import { connectEngine, locateEngine } from "@statewalker/fsm-process.core";
import { ClientStub } from "@statewalker/fsm-process.core/views";
import {
  applyTheme,
  connectionHost,
  Explorer,
  readTheme,
  ThemeSelect,
} from "@statewalker/fsm-process.view.react";
import { createRoot } from "react-dom/client";

const engine = connectEngine(
  await locateEngine(location.href),
  () => new Worker(new URL("./engine.worker.js", import.meta.url), { type: "module" }),
);
const client = new ClientStub("page");
client.connect(engine.explorer());

const root = document.getElementById("root");
const host = connectionHost(engine);

function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center gap-3 border-b px-3 py-1.5">
        <strong className="text-sm font-semibold">FSM process explorer</strong>
        <span className="flex-1" />
        <ThemeSelect />
      </header>
      <Explorer client={client} host={host} />
    </div>
  );
}

// The theme before the first paint (no flash of the other one).
applyTheme(readTheme());
if (root) createRoot(root).render(<App />);
