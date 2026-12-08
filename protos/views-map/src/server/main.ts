// PROTOTYPE - throwaway. The server side without Node specifics: a hub, the app, and a function
// that serves one connection (A2UI or plain JSON). `scripts/dev.mjs` wires it to WebSockets.

import { startApp } from "../app/app.ts";
import { a2uiProjections, viewTypes } from "../app/types.ts";
import { type Endpoint, serveA2ui, serveJson, ViewHub } from "../views/index.ts";

export function createViewsServer() {
  const hub = new ViewHub(viewTypes);
  startApp(hub);
  return {
    hub,
    connect(endpoint: Endpoint, mode: "a2ui" | "json"): () => void {
      return mode === "json"
        ? serveJson(hub, endpoint)
        : serveA2ui(hub, endpoint, { projections: a2uiProjections });
    },
  };
}
