// PROTOTYPE the shell: places surfaces by slot and owns what is purely the viewer's (theme, dark
// mode, panel sizes). It knows no process and no debugger: everything inside a panel arrives as an
// A2UI surface; the debugger keys (F8, F9/F10, Ctrl+F8, Ctrl+R) are sent as actions.

import { Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ViewChannel } from "../a2ui/channel";
import { SurfaceView } from "../a2ui/react/surface-view";
import type { Surface, SurfaceStore } from "../a2ui/surface-store";

const THEMES = ["zinc", "blue", "violet", "rose", "green", "orange"];

function useTheme() {
  const q = new URLSearchParams(location.search);
  const [theme, setTheme] = useState(
    THEMES.includes(q.get("theme") ?? "") ? (q.get("theme") as string) : "blue",
  );
  const [dark, setDark] = useState(q.get("dark") === "1");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", dark);
    const url = new URLSearchParams(location.search);
    url.set("theme", theme);
    if (dark) url.set("dark", "1");
    else url.delete("dark");
    history.replaceState(null, "", `?${url}`);
  }, [theme, dark]);
  return { theme, setTheme, dark, setDark };
}

const isEditing = () => {
  const el = document.activeElement as HTMLElement | null;
  return Boolean(el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable));
};

export function App({
  store,
  channel,
  disconnected,
}: {
  store: SurfaceStore;
  channel: ViewChannel;
  disconnected?: string;
}) {
  const surfaces = useSyncExternalStore(
    (fn) => store.subscribe(fn),
    () => store.all(),
  );
  const { theme, setTheme, dark, setDark } = useTheme();
  // the launched process goes in the URL (as the theme does), so a reload, the dev server's
  // included, comes back to it: `?process=` names the package loaded first
  const send = useCallback(
    (a: Parameters<ViewChannel["sendAction"]>[0]) => {
      if (a.action.name === "dbg.process") {
        const url = new URLSearchParams(location.search);
        url.set("process", String(a.action.context.value));
        history.replaceState(null, "", `?${url}`);
      }
      channel.sendAction(a);
    },
    [channel],
  );
  const slot = (name: string) => surfaces.find((s) => s.slot === name);

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (isEditing()) return;
      const name =
        e.key === "F8" && e.ctrlKey
          ? "dbg.bpActive"
          : e.key === "F8"
            ? "dbg.toggleRun"
            : e.key === "F9" || e.key === "F10"
              ? "dbg.step"
              : e.key === "r" && e.ctrlKey
                ? "dbg.restart"
                : undefined;
      if (!name) return;
      e.preventDefault();
      send({ action: { surfaceId: "debugger", name, context: {} } });
    };
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [send]);

  const view = (s: Surface | undefined, pad = "p-3") =>
    s ? (
      // Radix lays the viewport's content out as a table, which grows to the widest chart; a block
      // keeps each chart scrolling inside its own box instead.
      <ScrollArea className="h-full [&_[data-slot=scroll-area-viewport]>div]:!block">
        <div className={pad}>
          <SurfaceView store={store} surface={s} sendAction={send} />
        </div>
      </ScrollArea>
    ) : null;
  const top = slot("top");
  const left = slot("left");
  const center = slot("center");
  const bottom = slot("bottom");
  const right = slot("right");

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-full flex-col">
        {disconnected && (
          <Alert variant="destructive" className="rounded-none border-x-0 border-t-0">
            <AlertDescription>{disconnected}</AlertDescription>
          </Alert>
        )}
        <header className="flex items-start gap-3 border-b px-4 py-2">
          <div className="min-w-0 flex-1">
            {top && <SurfaceView store={store} surface={top} sendAction={send} />}
          </div>
          <div className="flex items-center gap-1">
            <Select value={theme} onValueChange={setTheme}>
              <SelectTrigger size="sm" className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THEMES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Dark mode"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
          </div>
        </header>
        <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
          <ResizablePanel defaultSize="24%" minSize="15%" className="bg-sidebar">
            {view(left)}
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel minSize="30%">
            {center ? (
              <ResizablePanelGroup orientation="vertical">
                <ResizablePanel defaultSize="58%" minSize="15%">
                  {view(center)}
                </ResizablePanel>
                <ResizableHandle />
                <ResizablePanel minSize="15%">{view(bottom)}</ResizablePanel>
              </ResizablePanelGroup>
            ) : (
              view(bottom)
            )}
          </ResizablePanel>
          {right && (
            <>
              <ResizableHandle />
              <ResizablePanel defaultSize="26%" minSize="15%" className="bg-sidebar">
                {view(right)}
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      </div>
    </TooltipProvider>
  );
}
