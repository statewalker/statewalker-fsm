// The `cellb-browser` runtime's ServiceWorker (test/cellb-browser.ts): CellB's router. Every path
// of the origin goes to the project the host tab runs (`fsm`), at the root as on its own Workers
// route, but the tab's own files (/__cellb/, this script); a page opened while no tab runs it goes
// to the host tab's page first. Each page of the project gets CellB's page script, which sends the
// page's WebSockets to the project through this ServiceWorker.
import { installProjectRouter } from "@statewalker/cellb/tabs";

self.addEventListener("install", () => void self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

installProjectRouter(self, {
  basePath: "/__cellb/projects/",
  root: {
    name: "fsm",
    passthrough: ["/__cellb/", "/cellb-sw.js"],
    hostPage: "/__cellb/",
    pageScript: "/__cellb/page-websocket.js",
  },
});
