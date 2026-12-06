// PROTOTYPE the process UI window (`?view=process-ui`): a2ui's renderer and nothing of the debugger.
// It meets the debugger page on a BroadcastChannel, renders the A2UI surface that arrives there,
// and sends the widgets' actions back on it. Opened by variant F's Process UI button or by hand;
// it reconnects when the debugger page reloads.

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Root } from "react-dom/client";
import {
  PROCESS_UI_BYE,
  PROCESS_UI_CHANNEL,
  PROCESS_UI_HELLO,
  PROCESS_UI_IDLE,
  PROCESS_UI_READY,
} from "@/live/process-ui-window";
import type { ServerMessage } from "../../../process-explorer-a2ui/src/a2ui/protocol.ts";
import { SurfaceView } from "../../../process-explorer-a2ui/src/a2ui/react/surface-view.tsx";
import { SurfaceStore } from "../../../process-explorer-a2ui/src/a2ui/surface-store.ts";
import { TooltipProvider } from "../../../process-explorer-a2ui/src/components/ui/tooltip.tsx";

const WAITING =
  "Waiting for the debugger: open variant F on this server (any tab of this browser).";
const IDLE =
  "The debugger shows no execution: execute a process description in variant F, or pick an execution.";
const GONE = "The debugger page was closed or reloaded: this window reconnects when it is back.";

function ProcessUi() {
  const [{ store, channel }] = useState(() => ({
    store: new SurfaceStore(),
    channel: new BroadcastChannel(PROCESS_UI_CHANNEL),
  }));
  const [status, setStatus] = useState(WAITING);
  /** bumped on every new surface, so the renderer starts afresh */
  const [generation, setGeneration] = useState(0);
  const surfaces = useSyncExternalStore(
    (fn) => store.subscribe(fn),
    () => store.all(),
  );
  const surface = surfaces[0];

  useEffect(() => {
    /** what an execution showed is gone with it (a closing page never deletes its surface) */
    const clear = (text: string) => {
      for (const s of store.all()) store.apply({ deleteSurface: { surfaceId: s.id } });
      setStatus(text);
    };
    const onMessage = (e: MessageEvent) => {
      const d = e.data;
      if (d?.type === PROCESS_UI_HELLO) channel.postMessage({ type: PROCESS_UI_READY });
      else if (d?.type === PROCESS_UI_IDLE) clear(IDLE);
      else if (d?.type === PROCESS_UI_BYE) clear(GONE);
      else if (typeof d === "object" && d !== null && !("type" in d) && !("action" in d)) {
        if ("createSurface" in d) setGeneration((g) => g + 1);
        store.apply(d as ServerMessage);
        setStatus("");
      }
    };
    channel.addEventListener("message", onMessage);
    channel.postMessage({ type: PROCESS_UI_READY });
    return () => channel.removeEventListener("message", onMessage);
  }, [store, channel]);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", localStorage.getItem("proto-dark") === "1");
  }, []);
  useEffect(() => {
    document.title = `Process UI${surface?.title ? ` · ${surface.title}` : ""}`;
  }, [surface?.title]);

  return (
    <TooltipProvider delayDuration={300}>
      <div className="h-full overflow-auto p-4">
        {status && (
          <p className="mb-3 rounded border px-3 py-2 text-muted-foreground text-sm">{status}</p>
        )}
        {surface && !status && (
          <>
            <h1 className="mb-3 font-semibold">{surface.title}</h1>
            <SurfaceView
              key={generation}
              store={store}
              surface={surface}
              sendAction={(a) => channel.postMessage(a)}
            />
          </>
        )}
      </div>
    </TooltipProvider>
  );
}

export function mountProcessUi(root: Root) {
  root.render(<ProcessUi />);
}
