// PROTOTYPE browser-only entry: core and view in one page, joined by a standard MessageChannel.
// The backend gets one port, the view the other; messages cross by structured clone.

import { backendChannel } from "../a2ui/channel";
import { ExplorerBackend } from "../core/debugger/explorer-backend";
import { productReport } from "../processes/product-report";
import { mountView } from "./mount-view";

const { port1, port2 } = new MessageChannel();
new ExplorerBackend(productReport, backendChannel(port1));
mountView(port2);
