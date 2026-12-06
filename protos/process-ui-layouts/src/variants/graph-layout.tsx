// PROTOTYPE variant D — graph-centred. The process graph is the interface, drawn as the explorer
// draws it: every state a collapsible panel with its own chart, live nodes and worker chips, the
// sub-states' panels nested inside, the active path open and highlighted at every level. A worker
// opens as its own graph (breadcrumbs lead back). The inspector beside it holds the selected
// state's data, its events and — when the process waits there — its form.
import { Crosshair, FileText, Hand, ScrollText } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { type Any, STAGES, store, useProcess } from "@/process/store";
import { CiteContext, Pill } from "@/widgets/common";
import { DocumentViewer, PartView, TocView } from "@/widgets/data";
import { StatePanels } from "@/widgets/process";
import { ReportDocument } from "@/widgets/report";
import { STOPS } from "@/widgets/stops";
import { Inspector } from "./process-layout";

export const name = "Graph-centred";

/** The run and its ancestors, root first. */
const lineage = (run: Any): Any[] => (run ? [...lineage(run.parent), run] : []);

export function GraphLayout() {
  const s = useProcess();
  const [runId, setRunId] = useState<string>();
  const [picked, setPicked] = useState<string[]>();
  const [sheet, setSheet] = useState<"document" | "source">();
  const run = (runId && s.engine.runs.get(runId)) || s.root;
  const isRoot = run === s.root;
  // the inspector follows the running state until a state is picked
  const followed = s.path.length > 1 ? s.path : undefined;
  const inspected = isRoot ? (picked ?? followed) : undefined;
  const inspectedKey = inspected?.at(-1) ?? (s.status === "done" ? "Deliver" : STAGES[0].key);
  const cite = (c: { doc: string; page: number; quote: string }) => {
    store.intent("focus", c.doc, c.page, c.quote);
    setSheet("source");
  };
  const openRun = (id: string) => {
    setRunId(id === s.root?.id ? undefined : id);
    setPicked(undefined);
  };
  return (
    <CiteContext.Provider value={cite}>
      <div className="flex h-full flex-col pb-14">
        <header className="flex items-center gap-3 border-b px-4 py-2">
          <span className="text-sm font-semibold">Product report process</span>
          <Pill tone={s.status === "done" ? "ok" : s.status === "running" ? "busy" : "muted"}>
            {s.status}
          </Pill>
          {s.stop && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-state-user/60 text-state-user"
              onClick={() => openRun(s.root.id)}
            >
              <Hand /> {STOPS[s.stop.stateKey]?.title} needs you
            </Button>
          )}
          <div className="ml-auto flex gap-1">
            <Button
              variant={isRoot && !picked ? "secondary" : "ghost"}
              size="sm"
              onClick={() => openRun(s.root?.id)}
              title="Follow the running state"
            >
              <Crosshair /> Follow
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSheet("document")}>
              <ScrollText /> Document
            </Button>
          </div>
        </header>
        <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
          <ResizablePanel defaultSize="64%" minSize="40%">
            {/* a plain scroller, not ScrollArea: its table wrapper would grow to the widest chart, and
                each chart must scroll sideways in its own box */}
            <div className="h-full overflow-x-hidden overflow-y-auto">
              <div className="min-w-0 p-4">
                {run ? (
                  <>
                    <nav className="mb-2 flex flex-wrap items-center gap-1 text-sm">
                      {lineage(run).map((r, i, all) => (
                        <span key={r.id} className="flex items-center gap-1">
                          {i > 0 && (
                            <span className="text-muted-foreground">
                              › {all[i - 1].stateLabel(r.parentState)} ⇉
                            </span>
                          )}
                          {r === run ? (
                            <b>{r.label}</b>
                          ) : (
                            <button
                              type="button"
                              className="text-primary hover:underline"
                              onClick={() => openRun(r.id)}
                            >
                              {r.label}
                            </button>
                          )}
                        </span>
                      ))}
                    </nav>
                    <StatePanels
                      run={run}
                      inspected={inspected}
                      onInspect={(p) => (isRoot ? setPicked(p) : undefined)}
                      onRun={openRun}
                    />
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Not started. Use Start in the bar below.
                  </p>
                )}
              </div>
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize="36%" minSize="25%">
            <ScrollArea className="h-full">
              {isRoot ? (
                inspectedKey !== s.config.key && (
                  <Inspector state={inspectedKey} onWorker={(w) => openRun(w.id)} />
                )
              ) : (
                <div className="space-y-3 p-4">
                  <h3 className="text-base font-semibold">{run.label}</h3>
                  <p className="text-sm text-muted-foreground">
                    {run.status} · {run.stateLabel(run.leaf?.key)}
                  </p>
                  {run.item?.facts && <PartView run={run} />}
                </div>
              )}
            </ScrollArea>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <Sheet open={Boolean(sheet)} onOpenChange={(o) => !o && setSheet(undefined)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              {sheet === "document" ? (
                <>
                  <ScrollText className="size-4" /> Document
                </>
              ) : (
                <>
                  <FileText className="size-4" /> Source
                </>
              )}
            </SheetTitle>
            <SheetDescription>
              {sheet === "document"
                ? "The report as it stands."
                : "The cited page, quote highlighted."}
            </SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            {sheet === "document" && (s.world?.report ? <ReportDocument /> : <TocView />)}
            {sheet === "source" && <DocumentViewer />}
          </div>
        </SheetContent>
      </Sheet>
    </CiteContext.Provider>
  );
}
