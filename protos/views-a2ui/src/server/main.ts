// PROTOTYPE - throwaway. The server side: one hub with the app, an A2UI stub per connection.
import { startApp } from "../app/app.ts";
import { viewTypes } from "../view-types/index.ts";
import { type Endpoint, serveA2ui, ViewHub } from "../views/index.ts";

export function createViewsServer() {
  const hub = new ViewHub(viewTypes);
  startApp(hub);
  return { hub, connect: (endpoint: Endpoint) => serveA2ui(hub, endpoint) };
}
