// PROTOTYPE browser-server entry, client side: the view only. Its port is a WebSocket to the server
// (`/a2ui` on the page's host) made into a MessagePort (src/a2ui/ws-port.ts). The core runs on the server.

import { openWebSocketPort } from "../a2ui/ws-port";
import { mountView } from "./mount-view";

const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/a2ui${location.search}`; // the query names the process package
openWebSocketPort(url).then(
  ({ port, signal }) => {
    const disconnected = mountView(port);
    signal.addEventListener("abort", () =>
      disconnected(
        "The connection to the server is closed. Reload the page to start a new session.",
      ),
    );
  },
  (error) => {
    document.body.textContent = `Cannot reach the explorer server at ${url}: ${error?.message ?? error}`;
  },
);
