// PROTOTYPE - throwaway. The dev server: one Node process hosting the hub and the app, serving
// the page through Vite's middleware and the stubs over WebSockets on /ws (?mode=a2ui|json).
//
//   node scripts/dev.mjs [port]

import http from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer as createVite } from "vite";
import { WebSocketServer } from "ws";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export async function startDevServer({ port = 5317 } = {}) {
  const vite = await createVite({
    root,
    configFile: join(root, "vite.config.ts"),
    server: { middlewareMode: true, hmr: false },
    appType: "spa",
    logLevel: "warn",
  });
  const { createViewsServer } = await vite.ssrLoadModule("/src/server/main.ts");
  const views = createViewsServer();

  const server = http.createServer((req, res) => vite.middlewares(req, res));
  const wss = new WebSocketServer({ noServer: true });
  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname !== "/ws") {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      const listeners = new Set();
      const endpoint = {
        postMessage: (data) => {
          if (ws.readyState === ws.OPEN) ws.send(data);
        },
        addEventListener: (_type, listener) => listeners.add(listener),
        removeEventListener: (_type, listener) => listeners.delete(listener),
      };
      ws.on("message", (data) => {
        for (const l of listeners) l({ data: data.toString() });
      });
      const off = views.connect(
        endpoint,
        url.searchParams.get("mode") === "json" ? "json" : "a2ui",
      );
      ws.on("close", off);
    });
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  const address = `http://127.0.0.1:${port}/`;
  return {
    url: address,
    hub: views.hub,
    async close() {
      for (const c of wss.clients) c.terminate();
      await new Promise((resolve) => server.close(resolve));
      await vite.close();
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 5317);
  const { url } = await startDevServer({ port });
  console.log(`views-map: ${url}  (second window: ${url}?page=2)`);
}
