// PROTOTYPE the view end: a surface store fed from one MessagePort, rendered by the shell. It holds
// no backend code, so a client page built from it carries only React, shadcn and the renderer.

import { createRoot } from "react-dom/client";
import { viewChannel } from "../a2ui/channel";
import type { MessagePortLike } from "../a2ui/port";
import { SurfaceStore } from "../a2ui/surface-store";
import { App } from "./app";

/** Render the explorer from `port`. The returned function shows a lost connection. */
export function mountView(port: MessagePortLike) {
  const channel = viewChannel(port);
  const store = new SurfaceStore();
  channel.onMessage((msg) => store.apply(msg));
  const el = document.getElementById("root");
  if (!el) throw new Error("no #root element");
  const root = createRoot(el);
  const render = (disconnected?: string) =>
    root.render(<App store={store} channel={channel} disconnected={disconnected} />);
  render();
  return (reason: string) => render(reason);
}
