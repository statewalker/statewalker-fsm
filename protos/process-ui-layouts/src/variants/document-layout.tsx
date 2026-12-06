// PROTOTYPE variant B — document-centred. The report is the interface from the first second: the
// page shows the template's sections as they are drafted, each section fills in (with citations)
// while its worker extracts it, and the assembled report replaces the draft in the Portable Text
// editor. The page holds only the document: every user stop (template review, requirements, TOC,
// gaps, report review) is a form in the right panel's "Your input" tab, which opens by itself when
// the process stops for the user. Chat, process and sources are the panel's other tabs.
import { Bot, FileText, Hand, ListTree, Workflow } from "lucide-react";
import { useEffect, useState } from "react";
import { ChatWelcome, ProcessChatProvider } from "@/chat/process-chat";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { type Any, STAGES, store, useProcess } from "@/process/store";
import { CiteContext, CitedText, Pill, StatusPill } from "@/widgets/common";
import { DocumentViewer, ExamplesView } from "@/widgets/data";
import {
  ActivityLog,
  StageStepper,
  StatusIcon,
  StepList,
  statusOf,
  WorkersList,
} from "@/widgets/process";
import { ReportDocument } from "@/widgets/report";
import { STOPS, StopForm } from "@/widgets/stops";

export const name = "Document-centred";

/** The sections the page shows before the report is assembled: parts if planned, else the template. */
function useSections() {
  const w = useProcess().world;
  if (!w) return [];
  if (w.toc.length)
    return w.toc.map((p: Any) => ({
      id: p.id,
      heading: p.heading,
      part: p,
      guidance: w.template.sections.find((t: Any) => t.id === p.id)?.guidance,
    }));
  return w.template.sections.map((t: Any) => ({
    id: t.id,
    heading: t.heading,
    guidance: t.guidance,
  }));
}

function Outline() {
  const s = useProcess();
  const sections = useSections();
  return (
    <div className="space-y-4 p-4">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <ListTree className="size-3.5" /> Outline
        </div>
        {sections.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Sections appear once the template is drafted.
          </p>
        )}
        <ul className="space-y-0.5">
          {sections.map((x: Any) => (
            <li key={x.id}>
              <a
                href={`#sec-${x.id}`}
                className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-accent"
              >
                <span
                  className={cn(
                    "size-2 shrink-0 rounded-full bg-muted-foreground/30",
                    x.part?.status === "filled" && "bg-state-done",
                    x.part?.gaps.length && "bg-state-warn",
                    x.part &&
                      !["planned", "filled", "gap"].includes(x.part.status) &&
                      "animate-pulse bg-primary",
                  )}
                />
                <span className="truncate">{x.heading}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <div className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Stages
        </div>
        <ul className="space-y-1">
          {STAGES.map((st) => (
            <li key={st.key} className="flex items-center gap-2 text-sm">
              <StatusIcon status={statusOf(st.key)} className="size-3.5" />
              <span className={cn(statusOf(st.key) === "todo" && "text-muted-foreground")}>
                {st.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {s.status === "idle" && (
        <p className="text-xs text-muted-foreground">Not started. Use Start in the bar below.</p>
      )}
    </div>
  );
}

/** The open user stop, if the process waits for the user. */
const openStop = (s: typeof store) => {
  const state = s.path.at(-1);
  return state && STOPS[state] ? state : undefined;
};

/** The "Your input" tab: the form of the stop the process waits at, else a note. */
function InputPanel() {
  const s = useProcess();
  const state = openStop(s);
  if (!state)
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-12 text-center text-sm text-muted-foreground">
        <Hand className="size-5" />
        <p>Nothing needs you right now.</p>
        <p>When the process stops for a review, its form opens here.</p>
      </div>
    );
  return (
    <Card className="gap-3 border-state-user/50 py-4 shadow-none ring-2 ring-state-user/15">
      <CardHeader className="px-4">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Hand className="size-4 text-state-user" /> {STOPS[state].title}{" "}
          <Pill tone="user">waiting for you</Pill>
        </CardTitle>
        <CardDescription>{STOPS[state].ask}</CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        <StopForm state={state} />
      </CardContent>
    </Card>
  );
}

/** The report before assembly: headings from the template/TOC, text as parts fill in. */
function DraftDocument() {
  const s = useProcess();
  const w = s.world;
  const sections = useSections();
  const product = w?.requirements.find((r: Any) => r.id === "product")?.answer ?? w?.product?.name;
  if (!w || !sections.length)
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-muted-foreground">
          Untitled product report
        </h1>
        <p className="text-sm text-muted-foreground">
          {s.status === "idle"
            ? "The document will take shape here once the process starts."
            : "Reading the house's example reports to find the structure every report shares…"}
        </p>
        {s.status !== "idle" && <ExamplesView />}
      </div>
    );
  return (
    <article>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">
        {product ? (
          `${product} — product report`
        ) : (
          <span className="text-muted-foreground">Product report (product not identified yet)</span>
        )}
      </h1>
      {sections.map((x: Any) => {
        const p = x.part;
        const busy = p && !["planned", "filled", "gap"].includes(p.status);
        return (
          <section key={x.id} id={`sec-${x.id}`} className="mb-6 scroll-mt-4">
            <h2 className="mb-1.5 flex items-center gap-2 text-base font-semibold">
              {x.heading} {p && <StatusPill status={p.status} />}
              {p?.gaps.map((g: string) => (
                <Pill key={g} tone="warn">
                  gap: {g}
                </Pill>
              ))}
            </h2>
            {p?.text ? (
              <CitedText text={p.text} facts={p.facts} className="text-[15px]" />
            ) : busy ? (
              <div className="space-y-2 py-1">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-4/5" />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                {x.guidance || "No guidance yet."}
              </p>
            )}
          </section>
        );
      })}
    </article>
  );
}

function SidePanel({ tab, setTab }: { tab: string; setTab: (t: string) => void }) {
  const s = useProcess();
  const waiting = Boolean(openStop(s));
  const stage = s.path[1];
  const leaf = s.path.at(-1);
  return (
    <Tabs value={tab} onValueChange={setTab} className="flex h-full flex-col gap-0">
      <div className="border-b px-3 py-2">
        <TabsList className="w-full">
          <TabsTrigger value="input" className={cn(waiting && "text-state-user")}>
            <Hand /> Your input
            {waiting && <span className="size-1.5 animate-pulse rounded-full bg-state-user" />}
          </TabsTrigger>
          <TabsTrigger value="chat">
            <Bot /> Assistant
          </TabsTrigger>
          <TabsTrigger value="process">
            <Workflow /> Process
          </TabsTrigger>
          <TabsTrigger value="sources">
            <FileText /> Sources
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="input" className="min-h-0 flex-1">
        <ScrollArea className="h-full">
          <div className="p-3">
            <InputPanel />
          </div>
        </ScrollArea>
      </TabsContent>
      <TabsContent value="chat" forceMount className="min-h-0 flex-1 data-[state=inactive]:hidden">
        <Thread components={{ Welcome: ChatWelcome }} autoFocus={false} />
      </TabsContent>
      <TabsContent value="process" className="min-h-0 flex-1">
        <ScrollArea className="h-full">
          <div className="space-y-4 p-4">
            {stage ? (
              <>
                <div className="text-sm font-medium">{s.label(stage)}</div>
                <StepList stage={stage} />
                {leaf && s.workersOf(leaf).length > 0 && <WorkersList state={leaf} />}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                {s.status === "done" ? "The process has ended." : "Not started."}
              </p>
            )}
            <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Activity
            </div>
            <ActivityLog limit={40} />
          </div>
        </ScrollArea>
      </TabsContent>
      <TabsContent value="sources" className="min-h-0 flex-1">
        <ScrollArea className="h-full">
          <div className="p-4">
            <DocumentViewer />
          </div>
        </ScrollArea>
      </TabsContent>
    </Tabs>
  );
}

export function DocumentLayout() {
  const s = useProcess();
  const [tab, setTab] = useState("chat");
  // a new stop (or a new visit of one) brings the "Your input" tab forward
  const stop = openStop(s);
  const stopVisit = stop ? `${stop}:${s.root?.visited.get(stop)}` : "";
  useEffect(() => {
    if (stopVisit) setTab("input");
  }, [stopVisit]);
  const cite = (c: { doc: string; page: number; quote: string }) => {
    store.intent("focus", c.doc, c.page, c.quote);
    setTab("sources");
  };
  return (
    <CiteContext.Provider value={cite}>
      <ProcessChatProvider actions={{ compact: true, stopFormElsewhere: "in the Your input tab" }}>
        <div className="flex h-full flex-col pb-14">
          <header className="flex items-center gap-3 border-b px-4 py-2">
            <FileText className="size-4 text-muted-foreground" />
            <span className="text-sm font-semibold">Product report</span>
            <Pill tone={s.status === "done" ? "ok" : s.status === "running" ? "busy" : "muted"}>
              {s.status === "running" ? s.label(s.path.at(-1) ?? "") : s.status}
            </Pill>
            <StageStepper className="ml-auto hidden overflow-x-auto xl:flex" />
          </header>
          <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
            <ResizablePanel defaultSize="17%" minSize="12%" className="bg-sidebar">
              <ScrollArea className="h-full">
                <Outline />
              </ScrollArea>
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel defaultSize="49%" minSize="35%">
              <ScrollArea className="h-full bg-muted/40">
                <div className="mx-auto my-6 max-w-3xl rounded-xl border bg-card px-10 py-8 shadow-sm">
                  {s.world?.report ? <ReportDocument /> : <DraftDocument />}
                </div>
              </ScrollArea>
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel defaultSize="34%" minSize="22%">
              <SidePanel tab={tab} setTab={setTab} />
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </ProcessChatProvider>
    </CiteContext.Provider>
  );
}
