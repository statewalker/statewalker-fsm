// PROTOTYPE browser only: core and view in one page, joined by a standard MessageChannel. The
// backend gets one port, the view the other; messages cross by structured clone. The package comes
// from the caller (src-processes/main-browser.tsx): nothing here knows a process.

import { backendChannel } from "../a2ui/channel";
import { ExplorerBackend } from "../core/debugger/explorer-backend";
import type { ProcessPackage } from "../core/engine/types";
import { mountView } from "./mount-view";

export function startBrowserExplorer(pkg: ProcessPackage) {
  const { port1, port2 } = new MessageChannel();
  new ExplorerBackend(pkg, backendChannel(port1));
  mountView(port2);
}
