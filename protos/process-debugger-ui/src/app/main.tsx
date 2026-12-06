// PROTOTYPE entry: five debugger UIs for one process run, on one page, switched by ?variant=A…F
// (the floating bar at the bottom, or ← / →). All variants share one DebugSession, so the position,
// breakpoints and watches survive a switch.

import { ChevronLeft, ChevronRight, Moon, Sun } from "lucide-react";
import { type ComponentType, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { DebugSession } from "@/debugger/session";
import { useDebugKeys } from "@/debugger/ui";
import { productReport, productReportRun } from "@/process/product-report";
import { IdeVariant } from "@/variants/a-ide";
import { DevToolsVariant } from "@/variants/b-devtools";
import { TimeTravelVariant } from "@/variants/c-time-travel";
import { CanvasVariant } from "@/variants/d-canvas";
import { TimelineVariant } from "@/variants/e-timeline";
import { FlameVariant } from "@/variants/f-flame";
import { mountProcessUi } from "./process-ui-view";

export type VariantProps = { session: DebugSession };

/** `ownSession`: the variant drives its own session (and keys), not the shared single-process one */
const VARIANTS: {
  key: string;
  name: string;
  View: ComponentType<VariantProps>;
  ownSession?: boolean;
}[] = [
  { key: "A", name: "IDE (VS Code / Visual Studio)", View: IdeVariant },
  { key: "B", name: "DevTools (Chrome Sources)", View: DevToolsVariant },
  { key: "C", name: "Time travel (Redux DevTools)", View: TimeTravelVariant },
  { key: "D", name: "Diagram canvas (Stately / Camunda)", View: CanvasVariant },
  { key: "E", name: "Timeline (Temporal / profiler)", View: TimelineVariant },
  { key: "F", name: "Flame tracks (processes and children)", View: FlameVariant, ownSession: true },
];

const session = new DebugSession(productReport, productReportRun);

const variantFromUrl = () => {
  const v = new URLSearchParams(location.search).get("variant")?.toUpperCase();
  return Math.max(
    0,
    VARIANTS.findIndex((x) => x.key === v),
  );
};

function App() {
  const [index, setIndex] = useState(variantFromUrl);
  const [dark, setDark] = useState(() => localStorage.getItem("proto-dark") === "1");
  useDebugKeys(session, !VARIANTS[index].ownSession);

  const go = (delta: number) => {
    const next = (index + delta + VARIANTS.length) % VARIANTS.length;
    const url = new URL(location.href);
    url.searchParams.set("variant", VARIANTS[next].key);
    history.replaceState(null, "", url);
    setIndex(next);
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("proto-dark", dark ? "1" : "0");
  }, [dark]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const { View, key, name } = VARIANTS[index];
  return (
    <>
      {/* the bottom strip is the switcher's, so it never covers a variant's own controls */}
      <div className="h-full pb-11">
        <View session={session} />
      </div>
      {/* the whole page is a prototype, so the bar ships in the built file too */}
      <div className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-zinc-900 px-2 py-1 text-xs text-white opacity-60 shadow-lg ring-1 ring-white/20 transition-opacity hover:opacity-100">
        <button
          type="button"
          className="rounded-full p-1 hover:bg-white/15"
          onClick={() => go(-1)}
          title="previous variant (←)"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-56 text-center font-medium">
          PROTOTYPE · {key} · {name}
        </span>
        <button
          type="button"
          className="rounded-full p-1 hover:bg-white/15"
          onClick={() => go(1)}
          title="next variant (→)"
        >
          <ChevronRight className="size-4" />
        </button>
        <button
          type="button"
          className="ml-1 rounded-full p-1 hover:bg-white/15"
          onClick={() => setDark(!dark)}
          title="theme"
        >
          {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
        </button>
      </div>
    </>
  );
}

const root = createRoot(document.getElementById("root") as HTMLElement);
// the same page, opened by variant F as its process UI window
if (new URLSearchParams(location.search).get("view") === "process-ui") mountProcessUi(root);
else root.render(<App />);
