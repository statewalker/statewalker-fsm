// PROTOTYPE browser only: core and view in one page, joined by a standard MessageChannel. The
// backend gets one port, the view the other; messages cross by structured clone. The catalog comes
// from the caller (src-processes/main-browser.tsx): nothing here knows a process.

import { backendChannel } from "../a2ui/channel";
import { type Catalog, ExplorerBackend } from "../core/debugger/explorer-backend";
import { mountView } from "./mount-view";

export function startBrowserExplorer(catalog: Catalog, process?: string) {
  const { port1, port2 } = new MessageChannel();
  new ExplorerBackend(catalog, backendChannel(port1), { process });
  mountView(port2);
}
