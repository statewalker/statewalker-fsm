// The explorer's page: the engine runs in a Worker; the page shows its explorer surfaces and
// reaches each run's views over MessagePorts.
import { connectViews } from "@statewalker/fsm-process.core";
import { Explorer, type ExplorerHost, transferFiles } from "@statewalker/fsm-process.view.react";
import { ClientStub } from "@statewalker/shared-views";
import { createRoot } from "react-dom/client";

const worker = new Worker(new URL("./engine.worker.js", import.meta.url), { type: "module" });
const { port1, port2 } = new MessageChannel();
worker.postMessage({ "fsm-process": "explorer" }, [port2]);
const client = new ClientStub("page");
client.connect(port1);

const host: ExplorerHost = {
  connectRun(run) {
    const port = connectViews(worker, run);
    const transfers = transferFiles(port);
    return {
      port,
      files: transfers.files,
      close() {
        transfers.close();
        port.close();
      },
    };
  },
};

const root = document.getElementById("root");
if (root) createRoot(root).render(<Explorer client={client} host={host} />);
