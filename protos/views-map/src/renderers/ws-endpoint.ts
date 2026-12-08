// PROTOTYPE - throwaway. A browser WebSocket as an Endpoint (messages queued until it opens).

import type { Endpoint } from "../views/index.ts";

export function wsEndpoint(mode: "a2ui" | "json"): Endpoint {
  const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws?mode=${mode}`;
  const ws = new WebSocket(url);
  const queue: string[] = [];
  ws.addEventListener("open", () => {
    for (const m of queue.splice(0)) ws.send(m);
  });
  return {
    postMessage(data) {
      if (ws.readyState === WebSocket.OPEN) ws.send(data);
      else queue.push(data);
    },
    addEventListener(_type, listener) {
      ws.addEventListener("message", (e) => listener({ data: e.data }));
    },
  };
}
