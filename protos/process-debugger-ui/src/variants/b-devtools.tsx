// PROTOTYPE variant B — DevTools (Chrome Sources panel). Navigator of the process tree on the left,
// the chart of one composite state in the middle (instead of a source file), the debugger sidebar on
// the right: control icons, "pause on gate failures" (= pause on exceptions), Watch, Breakpoints,
// Scope, Call stack and Event breakpoints grouped by actor (= Event listener breakpoints). Console in
// a bottom drawer (Esc toggles it).

import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  CircleDot,
  FileCode2,
  FolderOpen,
  Pause,
  Play,
  Redo2,
  StepForward,
  Undo2,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import type { VariantProps } from "@/app/main";
import { Checkbox } from "@/components/ui/checkbox";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { BreakpointList, CallStack, ConsoleView, WatchList } from "@/debugger/panels";
import { type DebugSession, useSession } from "@/debugger/session";
import { ActorBadge, DataTree } from "@/debugger/ui";
import { cn } from "@/lib/utils";
import { type Actor, baseKey, findNode, type ProcessNode, parentOf } from "@/process/model";

const FAILURE_EVENTS = ["templateInvalid", "citationsMissing", "changesRequested"];

function Pane({
  title,
  children,
  defaultOpen = true,
  extra,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  extra?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex h-6 w-full items-center gap-1 bg-muted/50 px-1 text-xs font-medium"
      >
        {open ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
        {title}
        <span className="ml-auto">{extra}</span>
      </button>
      {open && <div className="py-1">{children}</div>}
    </div>
  );
}

function Navigator({
  session,
  shown,
  onOpen,
}: {
  session: DebugSession;
  shown: string;
  onOpen: (key: string) => void;
}) {
  const { cursor } = useSession(session);
  const active = new Set(session.trace[cursor].to.map(baseKey));
  const rows: ReactNode[] = [];
  const visit = (n: ProcessNode, depth: number) => {
    const composite = !!n.children?.length;
    rows.push(
      <button
        type="button"
        key={n.key}
        onClick={() => onOpen(composite ? n.key : (parentOf(session.process, n.key)?.key ?? n.key))}
        className={cn(
          "flex w-full items-center gap-1 py-px text-left text-xs hover:bg-accent",
          n.key === shown && "bg-sky-500/15",
        )}
        style={{ paddingLeft: depth * 12 + 6 }}
      >
        {composite ? (
          <FolderOpen className="size-3.5 text-sky-600" />
        ) : (
          <FileCode2 className="size-3.5 text-muted-foreground" />
        )}
        <span
          className={cn(active.has(n.key) && "font-semibold text-amber-700 dark:text-amber-300")}
        >
          {n.key}
        </span>
        {active.has(n.key) && !composite && <CircleDot className="size-3 text-amber-500" />}
      </button>,
    );
    if (composite) for (const c of n.children ?? []) visit(c, depth + 1);
  };
  visit(session.process, 0);
  return <div className="py-1">{rows}</div>;
}

/** The children of one composite as a left-to-right flow; edges that skip back are listed below. */
function Chart({
  session,
  compositeKey,
  onOpen,
}: {
  session: DebugSession;
  compositeKey: string;
  onOpen: (key: string) => void;
}) {
  const { cursor } = useSession(session);
  const node = findNode(session.process, compositeKey) as ProcessNode;
  const step = session.trace[cursor];
  const leaf = step.to.at(-1);
  const activePath = new Set(step.to.map(baseKey));
  const kids = node.children ?? [];
  const idx = (k: string) => kids.findIndex((c) => c.key === k);
  const tr = node.transitions ?? [];
  const forward = (i: number) => tr.find(([f, , t]) => f === kids[i].key && t === kids[i + 1]?.key);
  const others = tr.filter(
    ([f, , t]) =>
      f !== "" && !(t !== "" && idx(t) === idx(f) + 1) && !(t === "" && idx(f) === kids.length - 1),
  );
  const exitEvent = tr.find(([f, , t]) => t === "" && f === kids.at(-1)?.key);
  const visits = (k: string) =>
    session.trace.slice(0, cursor + 1).filter((s) => s.entered.some((e) => baseKey(e) === k))
      .length;

  return (
    <div className="p-6">
      <div className="mb-1 text-xs text-muted-foreground">{node.summary}</div>
      <div className="flex flex-wrap items-center gap-y-6">
        <div className="mr-1 size-3 rounded-full bg-foreground" title="initial" />
        <ArrowRight className="mr-1 size-4 text-muted-foreground" />
        {kids.map((k, i) => {
          const bp = session.findBreakpoint("state", k.key);
          const isLeafActive = leaf && baseKey(leaf) === k.key;
          const onPath = activePath.has(k.key);
          const f = forward(i);
          return (
            <div key={k.key} className="flex items-center">
              <div
                className={cn(
                  "group relative w-44 rounded-lg border-2 bg-card p-2 shadow-sm",
                  onPath && "border-amber-500",
                  isLeafActive && "bg-amber-100 ring-4 ring-amber-400/40 dark:bg-amber-500/15",
                  !visits(k.key) && "opacity-60",
                )}
              >
                <button
                  type="button"
                  onClick={() => session.toggleBreakpoint("state", k.key)}
                  className={cn(
                    "absolute -top-2 -left-2 size-4 rounded-full border-2 border-background",
                    bp ? "bg-red-500" : "bg-muted opacity-0 group-hover:opacity-100",
                  )}
                  title="breakpoint on entry"
                />
                <button
                  type="button"
                  className="block w-full text-left"
                  onDoubleClick={() => k.children && onOpen(k.key)}
                  onClick={() => session.select(k.key)}
                >
                  <div className="flex items-center gap-1">
                    <span className="truncate text-sm font-medium">{k.label}</span>
                    {k.children && <FolderOpen className="ml-auto size-3.5 text-sky-600" />}
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    <ActorBadge actor={k.actor} />
                    {k.perItem && (
                      <span className="text-[10px] text-muted-foreground">per {k.perItem}</span>
                    )}
                    <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                      ×{visits(k.key)}
                    </span>
                  </div>
                </button>
                {k.children && (
                  <button
                    type="button"
                    onClick={() => onOpen(k.key)}
                    className="mt-1 text-[10px] text-sky-600 hover:underline"
                  >
                    open ↘
                  </button>
                )}
              </div>
              {(f || (i === kids.length - 1 && exitEvent)) && (
                <div className="flex flex-col items-center px-1">
                  <span
                    className={cn(
                      "font-mono text-[10px]",
                      step.event === (f ?? exitEvent)?.[1] &&
                        "rounded bg-sky-500/20 px-1 text-sky-700 dark:text-sky-300",
                    )}
                  >
                    {(f ?? exitEvent)?.[1]}
                  </span>
                  <ArrowRight className="size-5 text-muted-foreground" />
                </div>
              )}
            </div>
          );
        })}
        {exitEvent && (
          <div className="size-4 rounded-full border-4 border-foreground" title="final" />
        )}
      </div>
      {others.length > 0 && (
        <div className="mt-6 space-y-1">
          <div className="text-[11px] font-medium text-muted-foreground uppercase">
            Other transitions
          </div>
          {others.map(([f, e, t]) => (
            <div key={`${f}-${e}`} className="flex items-center gap-2 font-mono text-xs">
              <span className="rounded border border-dashed px-1.5">{f}</span>
              <span
                className={cn(
                  "text-amber-700 dark:text-amber-300",
                  step.event === e && "rounded bg-sky-500/20 px-1",
                )}
              >
                —{e}→
              </span>
              <span className="rounded border border-dashed px-1.5">{t || "exit"}</span>
              <button
                type="button"
                className={cn(
                  "ml-2 size-2.5 rounded-full",
                  session.findBreakpoint("event", e)
                    ? "bg-red-500"
                    : "bg-muted hover:bg-red-500/40",
                )}
                onClick={() => session.toggleBreakpoint("event", e)}
                title="breakpoint on this event"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EventBreakpoints({ session }: { session: DebugSession }) {
  useSession(session);
  const byActor = useMemo(() => {
    const m = new Map<Actor, Set<string>>();
    for (const s of session.trace) {
      if (!m.has(s.actor)) m.set(s.actor, new Set());
      m.get(s.actor)?.add(s.event);
    }
    return m;
  }, [session]);
  return (
    <div className="text-xs">
      {[...byActor].map(([actor, events]) => (
        <details key={actor} className="px-2">
          <summary className="cursor-pointer py-0.5">
            <ActorBadge actor={actor} />{" "}
            <span className="text-muted-foreground">{events.size} events</span>
          </summary>
          {[...events].map((e) => (
            <div key={e} className="flex items-center gap-1.5 py-0.5 pl-4 font-mono">
              <Checkbox
                id={`evbp-${e}`}
                className="size-3.5"
                checked={!!session.findBreakpoint("event", e)}
                onCheckedChange={() => session.toggleBreakpoint("event", e)}
              />
              <label htmlFor={`evbp-${e}`}>{e}</label>
            </div>
          ))}
        </details>
      ))}
    </div>
  );
}

function Btn({
  onClick,
  title,
  children,
}: {
  onClick: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="rounded p-1 text-sky-600 hover:bg-accent dark:text-sky-400"
    >
      {children}
    </button>
  );
}

function SidebarControls({ session }: { session: DebugSession }) {
  const { running } = useSession(session);
  return (
    <div className="flex items-center gap-0.5 border-b px-1 py-0.5">
      {running ? (
        <Btn onClick={session.pause} title="Pause script execution (F5)">
          <Pause className="size-4" />
        </Btn>
      ) : (
        <Btn onClick={session.continue} title="Resume script execution (F5)">
          <Play className="size-4" />
        </Btn>
      )}
      <Btn onClick={session.stepOver} title="Step over next event (F10)">
        <Redo2 className="size-4" />
      </Btn>
      <Btn onClick={session.stepInto} title="Step into next event (F11)">
        <ArrowDown className="size-4" />
      </Btn>
      <Btn onClick={session.stepOut} title="Step out of current state (⇧F11)">
        <ArrowUp className="size-4" />
      </Btn>
      <Btn onClick={session.stepInto} title="Step (F11)">
        <StepForward className="size-4" />
      </Btn>
      <span className="mx-1 h-4 w-px bg-border" />
      <Btn
        onClick={session.stepBack}
        title="Step back (F9) — not in Chrome, possible here: the run is recorded"
      >
        <Undo2 className="size-4" />
      </Btn>
    </div>
  );
}

export function DevToolsVariant({ session }: VariantProps) {
  const { cursor, running, stopReason, selected } = useSession(session);
  const step = session.step;
  const leaf = step.to.at(-1);
  const follow = leaf
    ? (parentOf(session.process, leaf)?.key ?? session.process.key)
    : session.process.key;
  const [pinned, setPinned] = useState<string>();
  const shown = pinned ?? follow;
  const [drawer, setDrawer] = useState(true);
  const [tab, setTab] = useState<"sources" | "console">("sources");
  const pauseOnFailures = FAILURE_EVENTS.every((e) => session.findBreakpoint("event", e));
  // a new position follows execution again
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset on cursor change only
  useEffect(() => {
    setPinned(undefined);
  }, [cursor]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer((d) => !d);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const crumbs: ProcessNode[] = [];
  for (
    let n: ProcessNode | undefined = findNode(session.process, shown);
    n;
    n = parentOf(session.process, n.key)
  )
    crumbs.unshift(n);
  const sel = selected
    ? findNode(session.process, selected)
    : leaf
      ? findNode(session.process, leaf)
      : undefined;
  const changed = new Set(step.changes.map((c) => c.key));

  const sources = (
    <ResizablePanelGroup orientation="horizontal">
      <ResizablePanel defaultSize="18%" minSize="10%">
        <div className="flex h-full flex-col">
          <div className="flex h-7 items-center gap-3 border-b px-2 text-xs">
            <span className="border-b-2 border-sky-500">Page</span>
            <span className="text-muted-foreground">Snippets</span>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            <Navigator session={session} shown={shown} onOpen={setPinned} />
          </div>
        </div>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel minSize="30%">
        <div className="flex h-full flex-col">
          <div className="flex h-7 shrink-0 items-center gap-1 border-b px-2 text-xs">
            <span className="flex items-center gap-1 rounded-t border-x border-t bg-background px-2 py-0.5">
              {shown}.chart <X className="size-3 text-muted-foreground" />
            </span>
          </div>
          <div className="flex h-7 shrink-0 items-center gap-1 border-b px-3 text-xs text-muted-foreground">
            {crumbs.map((c, i) => (
              <span key={c.key} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3" />}
                <button
                  type="button"
                  className="hover:text-foreground hover:underline"
                  onClick={() => setPinned(c.key)}
                >
                  {c.label}
                </button>
              </span>
            ))}
            {pinned && (
              <button
                type="button"
                className="ml-auto text-sky-600 hover:underline"
                onClick={() => setPinned(undefined)}
              >
                follow execution
              </button>
            )}
          </div>
          <div className="relative min-h-0 flex-1 overflow-auto">
            {!running && (
              <div className="sticky top-2 z-10 mx-auto flex w-fit items-center gap-2 rounded border border-amber-400 bg-amber-100 px-2 py-0.5 text-xs text-amber-900 shadow dark:bg-amber-900/60 dark:text-amber-100">
                Paused in debugger <span className="opacity-60">({stopReason})</span>
                <button type="button" onClick={session.continue} title="Resume">
                  <Play className="size-3.5" />
                </button>
                <button type="button" onClick={session.stepOver} title="Step over">
                  <Redo2 className="size-3.5" />
                </button>
              </div>
            )}
            <Chart session={session} compositeKey={shown} onOpen={setPinned} />
            {sel && (
              <div className="mx-6 mb-6 rounded border bg-muted/30 p-3 text-xs">
                <div className="mb-1 flex items-center gap-2">
                  <span className="font-medium">{sel.label}</span>
                  <ActorBadge actor={sel.actor} />
                  <span className="font-mono text-muted-foreground">{sel.key}</span>
                </div>
                <p className="text-muted-foreground">{sel.summary}</p>
              </div>
            )}
          </div>
        </div>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel defaultSize="28%" minSize="18%">
        <div className="flex h-full flex-col">
          <SidebarControls session={session} />
          <div className="min-h-0 flex-1 overflow-auto">
            <div className="border-b px-2 py-1 text-xs">
              <div className="flex items-center gap-1.5">
                <Checkbox
                  id="pause-on-failures"
                  className="size-3.5"
                  checked={pauseOnFailures}
                  onCheckedChange={() => {
                    for (const e of FAILURE_EVENTS)
                      if (!!session.findBreakpoint("event", e) === pauseOnFailures)
                        session.toggleBreakpoint("event", e);
                  }}
                />
                <label htmlFor="pause-on-failures">
                  Pause on gate failures{" "}
                  <span className="text-muted-foreground">(invalid / missing / changes)</span>
                </label>
              </div>
            </div>
            {!running && (
              <div className="border-b bg-amber-100/60 px-2 py-1 text-xs dark:bg-amber-900/30">
                <span className="font-medium">Paused</span>{" "}
                <span className="text-muted-foreground">on {stopReason}</span>
              </div>
            )}
            <Pane title="Watch">
              <WatchList session={session} />
            </Pane>
            <Pane title="Breakpoints">
              <BreakpointList session={session} />
            </Pane>
            <Pane title="Scope">
              <div className="px-2 text-[11px] font-semibold">This step</div>
              {step.changes.length ? (
                <DataTree
                  data={Object.fromEntries(step.changes.map((c) => [c.key, c.after]))}
                  changed={changed}
                />
              ) : (
                <div className="px-3 text-xs text-muted-foreground">no data changed</div>
              )}
              <div className="mt-1 px-2 text-[11px] font-semibold">Process</div>
              <DataTree data={step.data} changed={changed} />
            </Pane>
            <Pane title="Call Stack">
              <CallStack
                session={session}
                selected={selected}
                onSelect={(k) => setPinned(parentOf(session.process, k)?.key ?? k)}
              />
            </Pane>
            <Pane title="Event Breakpoints" defaultOpen={false}>
              <EventBreakpoints session={session} />
            </Pane>
          </div>
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );

  return (
    <div className="flex h-full flex-col bg-background text-foreground">
      <div className="flex h-8 shrink-0 items-center gap-0 border-b bg-muted/40 text-xs">
        {(["Elements", "Console", "Sources", "Network", "Performance", "Memory"] as const).map(
          (t) => {
            const key = t === "Sources" ? "sources" : t === "Console" ? "console" : undefined;
            return (
              <button
                type="button"
                key={t}
                disabled={!key}
                onClick={() => key && setTab(key)}
                className={cn(
                  "h-full px-3 disabled:text-muted-foreground/40",
                  key === tab && "border-b-2 border-sky-500 bg-background",
                )}
              >
                {t}
              </button>
            );
          },
        )}
        <span className="ml-auto px-3 text-muted-foreground">
          step {cursor}/{session.trace.length - 1}
        </span>
      </div>
      {tab === "console" ? (
        <div className="min-h-0 flex-1">
          <ConsoleView session={session} />
        </div>
      ) : (
        <ResizablePanelGroup orientation="vertical" className="min-h-0 flex-1">
          <ResizablePanel minSize="30%">{sources}</ResizablePanel>
          {drawer && (
            <>
              <ResizableHandle />
              <ResizablePanel defaultSize="24%" minSize="8%">
                <div className="flex h-full flex-col">
                  <div className="flex h-6 shrink-0 items-center gap-2 border-b bg-muted/40 px-2 text-xs">
                    <span className="border-b-2 border-sky-500">Console</span>
                    <button
                      type="button"
                      className="ml-auto"
                      onClick={() => setDrawer(false)}
                      title="close drawer (Esc)"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                  <div className="min-h-0 flex-1">
                    <ConsoleView session={session} />
                  </div>
                </div>
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      )}
    </div>
  );
}
