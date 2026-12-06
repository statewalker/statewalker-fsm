// PROTOTYPE the process as a conversation (assistant-ui). The store's feed becomes thread messages
// through an external-store runtime; process entries are tool calls rendered as generative UI:
//   stage     a card per stage: steps with status, and the data the stage produced
//   workers   a wave of parallel workers (sub-agents) with live progress
//   askUser   a user stop: the form inline while it is open, its outcome once answered
//   report    the assembled report document
//   delivered the delivered file
// Typed messages steer the open stop (the package's `steer` intent). No LLM: replies are the
// process's own.
import {
  AssistantRuntimeProvider,
  type ThreadMessageLike,
  useAssistantToolUI,
  useExternalStoreRuntime,
  useThreadViewport,
} from "@assistant-ui/react";
import { ChevronDown, Download, FileCheck2, Hand, Layers, Play, Users } from "lucide-react";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { type Any, type FeedEntry, STAGES, store, useProcess } from "@/process/store";
import { Pill } from "@/widgets/common";
import { StageData, StatusIcon, StepList, statusOf, WorkersList } from "@/widgets/process";
import { ReportDocument } from "@/widgets/report";
import { STOPS, StopForm } from "@/widgets/stops";

/** What a layout does when the chat asks to show something bigger. */
export type ChatActions = {
  openReport?: () => void;
  openWorker?: (run: Any) => void;
  compact?: boolean;
  /** Where the open stop's form lives when the layout shows it outside the chat ("on the page"). */
  stopFormElsewhere?: string;
};
const ChatActionsContext = createContext<ChatActions>({});
const useChatActions = () => useContext(ChatActionsContext);

type Turn = { id: string; role: "user" | "assistant"; entries: FeedEntry[] };

/** Consecutive assistant entries form one assistant turn (one message, several parts). */
function toTurns(feed: FeedEntry[]): Turn[] {
  const turns: Turn[] = [];
  for (const e of feed) {
    const last = turns.at(-1);
    if (e.role === "assistant" && last?.role === "assistant") last.entries.push(e);
    else turns.push({ id: e.id, role: e.role, entries: [e] });
  }
  return turns;
}
const turnsCache = new WeakMap<FeedEntry[], Turn[]>();
const turnsOf = (feed: FeedEntry[]) =>
  turnsCache.get(feed) ?? (turnsCache.set(feed, toTurns(feed)), turnsCache.get(feed) as Turn[]);

const toMessage = (t: Turn): ThreadMessageLike => {
  let open = false;
  const content = t.entries.map((e: Any) => {
    if (!("tool" in e)) return { type: "text" as const, text: e.text };
    const waiting = e.tool === "askUser" && !e.result;
    open ||= waiting;
    return {
      type: "tool-call" as const,
      toolCallId: e.id,
      toolName: e.tool,
      args: e.args,
      result: waiting ? undefined : (e.result ?? {}),
    };
  });
  return {
    id: t.id,
    role: t.role,
    content,
    status:
      t.role === "user"
        ? undefined
        : open
          ? { type: "requires-action", reason: "tool-calls" }
          : { type: "complete", reason: "stop" },
  };
};

function ToolCard({
  icon,
  title,
  description,
  tone,
  children,
  right,
}: {
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  tone?: "user" | "primary";
  children?: ReactNode;
  right?: ReactNode;
}) {
  const { compact } = useChatActions();
  return (
    <Card
      className={cn(
        "my-3 gap-3 py-4 shadow-none",
        tone === "user" && "border-state-user/50 ring-2 ring-state-user/15",
        tone === "primary" && "border-primary/40",
      )}
    >
      <CardHeader className="px-4">
        <CardTitle className="flex items-center gap-2 text-sm">
          {icon} {title} <span className="ml-auto">{right}</span>
        </CardTitle>
        {description && (
          <CardDescription className={cn(compact && "text-xs")}>{description}</CardDescription>
        )}
      </CardHeader>
      {children && <CardContent className="px-4">{children}</CardContent>}
    </Card>
  );
}

function StageCard({ stage }: { stage: string }) {
  const s = useProcess();
  const conf = s.config.states.find((x: Any) => x.key === stage);
  const status = statusOf(stage);
  const [open, setOpen] = useState(false);
  return (
    <ToolCard
      icon={<StatusIcon status={status} />}
      title={conf.label}
      description={conf.summary}
      right={
        <Pill tone={status === "done" ? "ok" : status === "todo" ? "muted" : "busy"}>
          {STAGES.findIndex((x) => x.key === stage) + 1} / {STAGES.length}
        </Pill>
      }
    >
      <StepList stage={stage} />
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="mt-1 -ml-2 h-7 text-muted-foreground">
            <ChevronDown className={cn("transition-transform", open && "rotate-180")} />{" "}
            {open ? "Hide" : "Show"} what it produced
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <StageData state={stage} />
        </CollapsibleContent>
      </Collapsible>
    </ToolCard>
  );
}

function WorkersCard({ state, wave, from }: { state: string; wave: number; from: number }) {
  const s = useProcess();
  const { openWorker } = useChatActions();
  const workers = s.workersOf(state).slice(from);
  const done = workers.filter((w: Any) => w.status === "done").length;
  const finished = workers.length > 0 && done === workers.length;
  const [show, setShow] = useState(false);
  return (
    <ToolCard
      icon={<Users className="size-4 text-primary" />}
      title={`${workers.length} parallel worker${workers.length === 1 ? "" : "s"} · ${s.label(state)}`}
      description={
        wave > 1
          ? `Wave ${wave}: only the parts sent back run again.`
          : s.stateConfig([s.config.key, ...findPath(state)]).summary
      }
      right={
        <Pill tone={done === workers.length ? "ok" : "busy"}>
          {done}/{workers.length}
        </Pill>
      }
    >
      {finished && !show ? (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 h-7 text-muted-foreground"
          onClick={() => setShow(true)}
        >
          <ChevronDown /> All {workers.length} finished · show them
        </Button>
      ) : (
        <WorkersList state={state} from={from} onOpen={openWorker} />
      )}
    </ToolCard>
  );
}

const findPath = (key: string): string[] => {
  for (const st of store.config.states) {
    if (st.key === key) return [key];
    if (st.states?.some((c: Any) => c.key === key)) return [st.key, key];
  }
  return [key];
};

/**
 * Answering a stop is the user's turn: jump to the newest message, so the viewport stays pinned
 * while the process continues (it only follows new content when it is already at the bottom).
 * Keyed on the store's answer count, not on a card's open→closed change: the card remounts when
 * its message completes, which loses any per-card memory.
 */
let scrolledFor = 0;
function useScrollOnAnswer() {
  const answered = useProcess().answered;
  const scrollToBottom = useThreadViewport((v) => v.scrollToBottom);
  useEffect(() => {
    if (answered < scrolledFor) scrolledFor = answered; // restarted
    if (answered === scrolledFor) return;
    scrolledFor = answered;
    scrollToBottom({ behavior: "instant" });
  }, [answered, scrollToBottom]);
}

function AskCard({ state, result }: { state: string; result?: { event: string } }) {
  const s = useProcess();
  const { stopFormElsewhere } = useChatActions();
  const stop = STOPS[state];
  const open = !result && s.path.at(-1) === state;
  useScrollOnAnswer();
  if (!open)
    return (
      <ToolCard
        icon={<Hand className="size-4 text-state-user" />}
        title={stop.title}
        right={<Pill tone="ok">{result ? s.label(result.event) : "closed"}</Pill>}
      />
    );
  return (
    <ToolCard
      icon={<Hand className="size-4 text-state-user" />}
      title={stop.title}
      description={stop.ask}
      tone="user"
      right={<Pill tone="user">waiting for you</Pill>}
    >
      {stopFormElsewhere ? (
        <p className="text-sm text-state-user">
          Answer {stopFormElsewhere}, or type here to steer.
        </p>
      ) : (
        <StopForm state={state} />
      )}
    </ToolCard>
  );
}

function ReportCard() {
  const { openReport } = useChatActions();
  return (
    <ToolCard
      icon={<Layers className="size-4 text-primary" />}
      title="Report assembled"
      description="Citations open their source page."
      tone="primary"
      right={
        openReport && (
          <Button size="sm" variant="outline" className="h-7" onClick={openReport}>
            Open
          </Button>
        )
      }
    >
      <div className="relative max-h-72 overflow-hidden">
        <ReportDocument views={false} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-card" />
      </div>
    </ToolCard>
  );
}

function DeliveredCard() {
  const d = useProcess().world?.delivered;
  if (!d) return null;
  return (
    <ToolCard
      icon={<FileCheck2 className="size-4 text-state-done" />}
      title="Report delivered"
      description={`${d.file} · ${d.bytes} bytes`}
    >
      <Button asChild size="sm" variant="secondary">
        <a
          download={d.file}
          href={`data:text/markdown;charset=utf-8,${encodeURIComponent(d.markdown)}`}
        >
          <Download /> Download markdown
        </a>
      </Button>
    </ToolCard>
  );
}

function ProcessToolUIs() {
  useAssistantToolUI({
    toolName: "stage",
    display: "standalone",
    render: ({ args }: Any) => <StageCard stage={args.stage} />,
  });
  useAssistantToolUI({
    toolName: "workers",
    display: "standalone",
    render: ({ args }: Any) => (
      <WorkersCard state={args.state} wave={args.wave} from={args.from ?? 0} />
    ),
  });
  useAssistantToolUI({
    toolName: "askUser",
    display: "standalone",
    render: ({ args, result }: Any) => (
      <AskCard state={args.state} result={result?.event ? result : undefined} />
    ),
  });
  useAssistantToolUI({
    toolName: "report",
    display: "standalone",
    render: () => <ReportCard />,
  });
  useAssistantToolUI({
    toolName: "delivered",
    display: "standalone",
    render: () => <DeliveredCard />,
  });
  return null;
}

export function ProcessChatProvider({
  children,
  actions = {},
}: {
  children: ReactNode;
  actions?: ChatActions;
}) {
  const s = useProcess();
  const runtime = useExternalStoreRuntime({
    messages: turnsOf(s.feed),
    convertMessage: toMessage,
    isRunning: false,
    onNew: async (m: Any) => {
      const text = m.content
        .filter((p: Any) => p.type === "text")
        .map((p: Any) => p.text)
        .join(" ")
        .trim();
      if (text) await store.send(text);
    },
  });
  return (
    <ChatActionsContext.Provider value={actions}>
      <AssistantRuntimeProvider runtime={runtime}>
        <ProcessToolUIs />
        {children}
      </AssistantRuntimeProvider>
    </ChatActionsContext.Provider>
  );
}

/** The empty-thread screen: what this assistant does, and how to start. */
export function ChatWelcome() {
  return (
    <div className="mb-6 flex flex-col gap-3 px-2">
      <p className="text-2xl font-medium tracking-tight">Product report assistant</p>
      <p className="text-muted-foreground">
        I build a cited product report from the house's example reports and the product's docset.
        I'll stop and ask you at five points: the template, the requirements, the table of contents,
        the gaps, and the final report.
      </p>
      <div>
        <Button onClick={() => store.start()}>
          <Play /> Start the report
        </Button>
      </div>
    </div>
  );
}
