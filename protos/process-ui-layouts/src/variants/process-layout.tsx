// PROTOTYPE variant C — process-centred. The process is the interface: a pipeline of the five
// stages (steps, worker progress), the FSM chart of the selected stage, and an inspector for the
// selected state that holds its data, its events and — when the process waits there — its form.
// The selection follows the run until the user picks a state. Chat and document are side sheets.
import { Bot, Crosshair, FileText, Hand, ScrollText } from "lucide-react";
import { useState } from "react";
import { ChatWelcome, ProcessChatProvider } from "@/chat/process-chat";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { type Any, STAGES, store, useProcess } from "@/process/store";
import { CiteContext, Pill, SectionTitle } from "@/widgets/common";
import { DocumentViewer, PartView, TocView } from "@/widgets/data";
import {
  ActivityLog,
  FsmChart,
  StageData,
  StatusIcon,
  StepList,
  statusOf,
  WorkersList,
} from "@/widgets/process";
import { ReportDocument } from "@/widgets/report";
import { STOPS, StopForm } from "@/widgets/stops";

export const name = "Process-centred";

const stageOf = (key: string) =>
  STAGES.find((st) => st.key === key)?.key ??
  store.config.states.find((x: Any) => x.states?.some((c: Any) => c.key === key))?.key;

function Pipeline({ selected, onSelect }: { selected?: string; onSelect: (k: string) => void }) {
  useProcess();
  return (
    <div className="grid grid-cols-5 gap-3">
      {STAGES.map((st, i) => {
        const status = statusOf(st.key);
        return (
          <Card
            key={st.key}
            className={cn(
              "gap-2 py-3 shadow-none transition-colors",
              status === "active" && "border-primary/60 ring-2 ring-primary/15",
              status === "waiting" && "border-state-user/60 ring-2 ring-state-user/20",
              status === "todo" && "opacity-70",
            )}
          >
            <CardHeader className="px-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <span className="flex size-5 items-center justify-center rounded-full bg-muted text-[11px] tabular-nums">
                  {i + 1}
                </span>
                <button
                  type="button"
                  className="truncate hover:underline"
                  onClick={() => onSelect(st.key)}
                >
                  {st.label}
                </button>
                <StatusIcon status={status} className="ml-auto size-3.5" />
              </CardTitle>
            </CardHeader>
            <CardContent className="px-1.5">
              <StepList stage={st.key} selected={selected} onSelect={onSelect} />
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export function Inspector({ state, onWorker }: { state: string; onWorker: (r: Any) => void }) {
  const s = useProcess();
  const stage = stageOf(state);
  const path = stage === state ? [s.config.key, state] : [s.config.key, stage, state];
  const conf = s.stateConfig(path);
  const status = statusOf(state);
  const waiting = s.path.at(-1) === state && STOPS[state];
  const events = Object.entries(conf.events ?? {}) as [string, Any][];
  const lastEvent = s.root?.log
    .filter((l: Any) => l.kind === "event" && l.proposal?.from === state)
    .at(-1);
  return (
    <div className="space-y-4 p-4">
      <div>
        <div className="flex items-center gap-2">
          <StatusIcon status={status} />
          <h3 className="text-base font-semibold">{conf.label ?? s.label(state)}</h3>
          {conf.actor === "user" && <Pill tone="user">you</Pill>}
          {s.root?.visited.get(state) > 1 && <Pill>visited {s.root.visited.get(state)}×</Pill>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{conf.summary}</p>
        {conf.goal && (
          <p className="mt-1 text-sm">
            <span className="text-muted-foreground">Goal:</span> {conf.goal}
          </p>
        )}
      </div>
      {waiting && (
        <Card className="gap-3 border-state-user/50 py-4 ring-2 ring-state-user/15">
          <CardHeader className="px-4">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Hand className="size-4 text-state-user" /> {STOPS[state].ask}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <StopForm state={state} />
          </CardContent>
        </Card>
      )}
      {s.workersOf(state).length > 0 && (
        <div>
          <SectionTitle>Workers</SectionTitle>
          <WorkersList state={state} onOpen={onWorker} />
        </div>
      )}
      {events.length > 0 && (
        <div>
          <SectionTitle>Leaves on</SectionTitle>
          <div className="space-y-1.5">
            {events.map(([ev, info]) => (
              <div
                key={ev}
                className={cn(
                  "rounded-md border px-2.5 py-1.5 text-xs",
                  lastEvent?.proposal?.event === ev && "border-primary/50 bg-primary/5",
                )}
              >
                <div className="flex items-center gap-1.5 font-medium">
                  {s.label(ev)}{" "}
                  <Badge variant="outline" className="text-[10px] font-normal">
                    {info.source}
                  </Badge>
                </div>
                <div className="text-muted-foreground">when {info.condition}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {lastEvent?.proposal?.facts && (
        <div>
          <SectionTitle>Why it moved on</SectionTitle>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
            {Object.entries(lastEvent.proposal.facts).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="truncate">
                  {typeof v === "object" ? JSON.stringify(v) : String(v)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {!waiting && stage !== "ReportGeneration" && (
        <div>
          <SectionTitle>Data</SectionTitle>
          <StageData state={state} />
        </div>
      )}
    </div>
  );
}

type OpenSheet = "chat" | "document" | "source" | { worker: Any } | undefined;

export function ProcessLayout() {
  const s = useProcess();
  const [picked, setPicked] = useState<string>();
  const [sheet, setSheet] = useState<OpenSheet>();
  const following = !picked;
  const state = picked ?? s.path.at(-1) ?? (s.status === "done" ? "Deliver" : STAGES[0].key);
  const stage = stageOf(state) ?? STAGES[0].key;
  const cite = (c: { doc: string; page: number; quote: string }) => {
    store.intent("focus", c.doc, c.page, c.quote);
    setSheet("source");
  };
  const stop = s.stop;
  return (
    <CiteContext.Provider value={cite}>
      <ProcessChatProvider
        actions={{
          openReport: () => setSheet("document"),
          openWorker: (w) => setSheet({ worker: w }),
          stopFormElsewhere: "in the inspector",
        }}
      >
        <div className="flex h-full flex-col pb-14">
          <header className="flex items-center gap-3 border-b px-4 py-2">
            <span className="text-sm font-semibold">Product report process</span>
            <Pill tone={s.status === "done" ? "ok" : s.status === "running" ? "busy" : "muted"}>
              {s.status}
            </Pill>
            {stop && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 border-state-user/60 text-state-user"
                onClick={() => setPicked(undefined)}
              >
                <Hand /> {STOPS[stop.stateKey]?.title} needs you
              </Button>
            )}
            <div className="ml-auto flex gap-1">
              <Button
                variant={following ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setPicked(undefined)}
                title="Follow the running state"
              >
                <Crosshair /> Follow
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSheet("document")}>
                <ScrollText /> Document
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSheet("chat")}>
                <Bot /> Assistant
              </Button>
            </div>
          </header>
          <div className="border-b bg-muted/30 p-3">
            <Pipeline selected={state} onSelect={setPicked} />
          </div>
          <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
            <ResizablePanel defaultSize="62%" minSize="35%">
              <Tabs defaultValue="chart" className="flex h-full flex-col gap-0">
                <div className="flex items-center justify-between border-b px-3 py-1.5">
                  <TabsList>
                    <TabsTrigger value="chart">{s.label(stage)} · chart</TabsTrigger>
                    <TabsTrigger value="overview">Whole process</TabsTrigger>
                    <TabsTrigger value="log">Activity</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="chart" className="min-h-0 flex-1 overflow-auto p-4">
                  <FsmChart path={[s.config.key, stage]} onPick={setPicked} />
                </TabsContent>
                <TabsContent value="overview" className="min-h-0 flex-1 overflow-auto p-4">
                  <FsmChart onPick={setPicked} />
                </TabsContent>
                <TabsContent value="log" className="min-h-0 flex-1 overflow-auto p-4">
                  <ActivityLog limit={200} />
                </TabsContent>
              </Tabs>
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel defaultSize="38%" minSize="25%">
              <ScrollArea className="h-full">
                <Inspector state={state} onWorker={(w) => setSheet({ worker: w })} />
              </ScrollArea>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
        <Sheet open={Boolean(sheet)} onOpenChange={(o) => !o && setSheet(undefined)}>
          <SheetContent
            className={cn("w-full sm:max-w-2xl", sheet === "chat" ? "p-0" : "overflow-y-auto")}
          >
            <SheetHeader className={cn(sheet === "chat" && "border-b")}>
              <SheetTitle className="flex items-center gap-2">
                {sheet === "chat" ? (
                  <>
                    <Bot className="size-4" /> Assistant
                  </>
                ) : sheet === "document" ? (
                  <>
                    <ScrollText className="size-4" /> Document
                  </>
                ) : sheet === "source" ? (
                  <>
                    <FileText className="size-4" /> Source
                  </>
                ) : typeof sheet === "object" ? (
                  sheet.worker.label
                ) : (
                  ""
                )}
              </SheetTitle>
              <SheetDescription>
                {sheet === "chat"
                  ? "Steer the process; stops also appear here."
                  : sheet === "document"
                    ? "The report as it stands."
                    : sheet === "source"
                      ? "The cited page, quote highlighted."
                      : "One parallel worker."}
              </SheetDescription>
            </SheetHeader>
            {sheet === "chat" ? (
              <div className="min-h-0 flex-1">
                <Thread components={{ Welcome: ChatWelcome }} />
              </div>
            ) : (
              <div className="px-4 pb-6">
                {sheet === "document" && (s.world?.report ? <ReportDocument /> : <TocView />)}
                {sheet === "source" && <DocumentViewer />}
                {typeof sheet === "object" &&
                  (sheet.worker.item?.facts ? (
                    <PartView run={sheet.worker} />
                  ) : (
                    <FsmChart run={sheet.worker} />
                  ))}
              </div>
            )}
          </SheetContent>
        </Sheet>
      </ProcessChatProvider>
    </CiteContext.Provider>
  );
}
