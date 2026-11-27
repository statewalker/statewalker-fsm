// PROTOTYPE page entry: the one place a process package meets the explorer. The backend (engine +
// debugger + the package) and the view (surface store + shadcn renderer) share nothing but the
// channel; replacing createLocalChannel with a socket or a worker moves the backend out unchanged.

import { createRoot } from "react-dom/client";
import { createLocalChannel } from "../a2ui/channel";
import { SurfaceStore } from "../a2ui/surface-store";
import { ExplorerBackend } from "../core/debugger/explorer-backend";
import { productReport } from "../processes/product-report";
import { App } from "./app";

const channel = createLocalChannel();
const store = new SurfaceStore();
channel.view.onMessage((msg) => store.apply(msg));
new ExplorerBackend(productReport, channel.backend);

const root = document.getElementById("root");
if (root) createRoot(root).render(<App store={store} channel={channel.view} />);
