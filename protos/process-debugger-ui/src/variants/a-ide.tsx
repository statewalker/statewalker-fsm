// PROTOTYPE variant A — the IDE (VS Code / Visual Studio). The process definition is the "source":
// one line per state and per transition, a gutter for breakpoints, the active state as the current
// line, visit and fire counts as inline values. Around it the standard panels: debug toolbar,
// Variables (Autos = what changed since the selected frame was entered), Watch, Call stack (the
// active states), Breakpoints, and a bottom panel with the Debug console and the Event log.

import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Bug,
  ChevronDown,
  ChevronRight,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Square,
  Undo2,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { VariantProps } from "@/app/main";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { BreakpointList, CallStack, ConsoleView, WatchList } from "@/debugger/panels";
import { type DebugSession, useSession } from "@/debugger/session";
import { ActorBadge, DataTree, short } from "@/debugger/ui";
import { cn } from "@/lib/utils";
import { baseKey, type ProcessNode } from "@/process/model";

type Line =
  | { kind: "state"; node: ProcessNode; depth: number; root?: boolean }
  | { kind: "initial"; to: string; depth: number }
  | { kind: "on"; from: string; event: string; to: string; depth: number };

function sourceLines(node: ProcessNode, depth = 0): Line[] {
  const out: Line[] = [{ kind: "state", node, depth, root: depth === 0 }];
  const tr = node.transitions ?? [];
  const initial = tr.find(([from]) => from === "");
  if (initial) out.push({ kind: "initial", to: initial[2], depth: depth + 1 });
  for (const child of node.children ?? []) {
    out.push(...sourceLines(child, depth + 1));
    for (const [from, event, to] of tr)
      if (from === child.key)
        out.push({ kind: "on", from, event, to: to || "exit", depth: depth + 2 });
  }
  return out;
}

function Section({
  title,
  children,
  actions,
  defaultOpen = true,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b">
      <div className="flex h-6 items-center gap-1 px-1 text-[11px] font-bold tracking-wide uppercase">
        <button
          type="button"
          className="flex flex-1 items-center gap-1"
          onClick={() => setOpen(!open)}
        >
          {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          {title}
        </button>
        {actions}
      </div>
      {open && <div className="pb-1">{children}</div>}
    </div>
  );
}

function ToolButton({
  label,
  keys,
  onClick,
  children,
  disabled,
  className,
}: {
  label: string;
  keys?: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={cn("rounded p-1 hover:bg-accent disabled:opacity-30", className)}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>
        {label} {keys && <span className="opacity-60">({keys})</span>}
      </TooltipContent>
    </Tooltip>
  );
}

export function DebugToolbar({ session }: { session: DebugSession }) {
  const { running, cursor } = useSession(session);
  const last = cursor === session.trace.length - 1;
  return (
    <div className="flex items-center gap-0.5 rounded-md border bg-card px-1 shadow-sm">
      <span className="cursor-grab px-0.5 text-muted-foreground">⋮⋮</span>
      {running ? (
        <ToolButton label="Pause" keys="F5" onClick={session.pause}>
          <Pause className="size-4 text-sky-500" />
        </ToolButton>
      ) : (
        <ToolButton label="Continue" keys="F5" onClick={session.continue} disabled={last}>
          <Play className="size-4 text-sky-500" />
        </ToolButton>
      )}
      <ToolButton
        label="Step over (next event at this level)"
        keys="F10"
        onClick={session.stepOver}
        disabled={last}
      >
        <Redo2 className="size-4 text-sky-500" />
      </ToolButton>
      <ToolButton
        label="Step into (next event)"
        keys="F11"
        onClick={session.stepInto}
        disabled={last}
      >
        <ArrowDownToLine className="size-4 text-sky-500" />
      </ToolButton>
      <ToolButton
        label="Step out (until the parent state is left)"
        keys="⇧F11"
        onClick={session.stepOut}
        disabled={last}
      >
        <ArrowUpFromLine className="size-4 text-sky-500" />
      </ToolButton>
      <ToolButton label="Step back" keys="F9" onClick={session.stepBack} disabled={cursor === 0}>
        <Undo2 className="size-4 text-sky-500" />
      </ToolButton>
      <ToolButton label="Restart" onClick={session.restart}>
        <RotateCcw className="size-4 text-emerald-500" />
      </ToolButton>
      <ToolButton label="Stop (stub)" onClick={() => session.sendEvent("stop")}>
        <Square className="size-4 text-red-500" />
      </ToolButton>
    </div>
  );
}

function SourceView({ session }: { session: DebugSession }) {
  const { cursor, breakpoints, selected } = useSession(session);
  const lines = useMemo(() => sourceLines(session.process), [session]);
  const step = session.step;
  const activeLeaf = step.to.at(-1);
  const activeKeys = new Set(step.to.map(baseKey));
  const frameKey = selected ? baseKey(selected) : undefined;
  const upTo = session.trace.slice(0, cursor + 1);
  const current = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll when the position changes
  useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest" });
  }, [cursor, frameKey]);

  return (
    <div className="h-full overflow-auto py-1 font-mono text-[13px] leading-6">
      {lines.map((line, i) => {
        const n = i + 1;
        let bpKind: "state" | "event" | undefined;
        let bpTarget = "";
        let body: ReactNode;
        let inline: ReactNode = null;
        let isCurrent = false;
        let inStack = false;
        let isFrame = false;
        let isLastEvent = false;
        if (line.kind === "state") {
          const k = line.node.key;
          bpKind = "state";
          bpTarget = k;
          isCurrent = activeLeaf !== undefined && baseKey(activeLeaf) === k;
          inStack = activeKeys.has(k) && !isCurrent;
          isFrame = frameKey === k;
          const visits = upTo.filter((s) => s.entered.some((e) => baseKey(e) === k)).length;
          body = (
            <>
              <span className="text-pink-600 dark:text-pink-400">
                {line.root ? "process" : "state"}
              </span>{" "}
              <span className="text-sky-700 dark:text-sky-300">{k}</span>{" "}
              <span className="text-emerald-700 dark:text-emerald-400">"{line.node.label}"</span>
              {line.node.perItem && (
                <>
                  {" "}
                  <span className="text-pink-600 dark:text-pink-400">per</span> {line.node.perItem}
                </>
              )}{" "}
              {line.node.actor && <ActorBadge actor={line.node.actor} />}
            </>
          );
          const item = step.to.find((e) => baseKey(e) === k)?.split("#")[1];
          if (visits)
            inline = (
              <>
                visits: {visits}
                {item && ` · ${line.node.perItem} = "${item}"`}
                {isCurrent && ` · since step ${session.stack()[0]?.enteredAt}`}
              </>
            );
        } else if (line.kind === "initial") {
          body = (
            <>
              <span className="text-pink-600 dark:text-pink-400">initial</span>{" "}
              <span className="text-muted-foreground">→</span> {line.to}
            </>
          );
        } else {
          bpKind = "event";
          bpTarget = line.event;
          const fired = upTo.filter(
            (s) => s.event === line.event && s.exited.some((e) => baseKey(e) === line.from),
          ).length;
          isLastEvent =
            step.event === line.event && step.exited.some((e) => baseKey(e) === line.from);
          body = (
            <>
              <span className="text-pink-600 dark:text-pink-400">on</span>{" "}
              <span className="text-amber-700 dark:text-amber-300">{line.event}</span>{" "}
              <span className="text-muted-foreground">→</span> {line.to}
            </>
          );
          if (fired) inline = <>fired: {fired}</>;
        }
        const bp = bpKind ? session.findBreakpoint(bpKind, bpTarget) : undefined;
        return (
          <div
            key={n}
            ref={isCurrent ? current : undefined}
            className={cn(
              "group flex items-center pr-4",
              isCurrent && "bg-amber-300/40 dark:bg-amber-400/20",
              inStack && "bg-amber-200/20 dark:bg-amber-400/5",
              isFrame && !isCurrent && "bg-emerald-300/30 dark:bg-emerald-400/15",
              isLastEvent && "bg-sky-300/20 dark:bg-sky-400/10",
            )}
          >
            <button
              type="button"
              disabled={!bpKind}
              onClick={() => bpKind && session.toggleBreakpoint(bpKind, bpTarget)}
              className="flex w-14 shrink-0 items-center justify-end gap-1 pr-2 text-right text-muted-foreground/70"
              title={bpKind ? `toggle ${bpKind} breakpoint` : undefined}
            >
              <span
                className={cn(
                  "size-2.5 rounded-full",
                  bp
                    ? bp.enabled
                      ? "bg-red-500"
                      : "border border-red-500"
                    : bpKind && "group-hover:bg-red-500/30",
                )}
              />
              <span className="w-6 text-[11px]">{n}</span>
            </button>
            <span className="w-4 shrink-0 text-amber-500">
              {isCurrent ? "➜" : isFrame ? "↳" : ""}
            </span>
            <span className="whitespace-pre">{"  ".repeat(line.depth)}</span>
            <span className="whitespace-nowrap">{body}</span>
            {inline && (
              <span className="ml-4 rounded bg-muted px-1.5 text-[11px] whitespace-nowrap text-muted-foreground italic">
                {inline}
              </span>
            )}
            {bp?.condition && (
              <span className="ml-2 text-[11px] text-red-500">if {bp.condition}</span>
            )}
          </div>
        );
      })}
      {breakpoints.length === 0 && (
        <p className="mt-4 px-16 text-xs text-muted-foreground">
          Click the gutter left of a line number to set a breakpoint on a state (entry) or a
          transition (event).
        </p>
      )}
    </div>
  );
}

function EventLog({ session }: { session: DebugSession }) {
  const { cursor } = useSession(session);
  return (
    <div className="h-full overflow-auto font-mono text-xs">
      <table className="w-full">
        <tbody>
          {session.trace.slice(0, cursor + 1).map((s) => (
            <tr
              key={s.index}
              className={cn("cursor-pointer hover:bg-accent", s.index === cursor && "bg-accent")}
              onClick={() => session.jumpTo(s.index)}
            >
              <td className="w-10 pl-2 text-muted-foreground">#{s.index}</td>
              <td className="w-16">{(s.at / 1000).toFixed(1)}s</td>
              <td className="w-16">
                <ActorBadge actor={s.actor} />
              </td>
              <td className="text-amber-700 dark:text-amber-300">{s.event}</td>
              <td className="text-muted-foreground">
                {s.exited.map(baseKey).join(" ⟵ ") || "—"} → {s.entered.join(" → ") || "(finished)"}
              </td>
              <td className="pr-2 text-muted-foreground">{s.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function IdeVariant({ session }: VariantProps) {
  const { cursor, running, stopReason, selected } = useSession(session);
  const [bottom, setBottom] = useState<"console" | "log">("console");
  const step = session.step;
  const frames = session.stack();
  const frame = frames.find((f) => f.key === selected) ?? frames[0];
  // Autos: the data changed since the selected frame was entered
  const autos = useMemo(() => {
    const from = frame?.enteredAt ?? cursor;
    const keys = new Set(
      session.trace.slice(from, cursor + 1).flatMap((s) => s.changes.map((c) => c.key)),
    );
    return [...keys].map((k) => ({
      k,
      v: session.watchValue(k.replace(/\.(\w+)/g, "?.$1")).value,
    }));
  }, [session, frame, cursor]);
  const changed = new Set(step.changes.map((c) => c.key));

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-full flex-col bg-background text-foreground">
        {/* title bar + floating debug toolbar */}
        <div className="relative flex h-9 shrink-0 items-center border-b bg-sidebar px-3 text-xs">
          <Bug className="mr-2 size-4 text-orange-500" />
          <span className="font-medium">RUN AND DEBUG</span>
          <span className="ml-2 rounded border px-1.5 py-0.5 text-muted-foreground">
            ▶ Product report · run 2026-11-30 14:02
          </span>
          <div className="absolute left-1/2 -translate-x-1/2">
            <DebugToolbar session={session} />
          </div>
        </div>
        <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
          <ResizablePanel defaultSize="26%" minSize="16%" className="bg-sidebar">
            <div className="h-full overflow-auto">
              <Section title="Variables">
                <div className="px-2 text-[11px] font-semibold text-muted-foreground">
                  Autos · since {frame ? `${frame.label} was entered` : "start"}
                </div>
                {autos.length ? (
                  autos.map(({ k, v }) => (
                    <div
                      key={k}
                      className={cn(
                        "flex gap-1 px-3 font-mono text-xs leading-5",
                        changed.has(k) && "bg-amber-400/20",
                      )}
                    >
                      <span className="text-purple-700 dark:text-purple-300">{k}</span>:{" "}
                      <span className="truncate">{short(v)}</span>
                    </div>
                  ))
                ) : (
                  <div className="px-3 text-xs text-muted-foreground">nothing changed yet</div>
                )}
                <div className="mt-1 px-2 text-[11px] font-semibold text-muted-foreground">
                  Process data
                </div>
                <DataTree data={step.data} changed={changed} />
              </Section>
              <Section title="Watch">
                <WatchList session={session} />
              </Section>
              <Section
                title="Call stack"
                actions={
                  <span className="mr-1 text-[10px] font-normal text-muted-foreground normal-case">
                    {running ? "RUNNING" : `PAUSED ON ${stopReason.toUpperCase()}`}
                  </span>
                }
              >
                <CallStack
                  session={session}
                  selected={selected}
                  onSelect={(k) => session.select(k === frames[0]?.key ? undefined : k)}
                />
              </Section>
              <Section title="Breakpoints">
                <BreakpointList session={session} />
              </Section>
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel minSize="30%">
            <ResizablePanelGroup orientation="vertical">
              <ResizablePanel defaultSize="66%" minSize="20%">
                <div className="flex h-full flex-col">
                  <div className="flex h-8 shrink-0 items-end border-b bg-sidebar">
                    <div className="flex h-full items-center gap-2 border-r border-t-2 border-t-sky-500 bg-background px-3 text-xs">
                      product-report.process <span className="text-muted-foreground">×</span>
                    </div>
                  </div>
                  <div className="flex h-6 shrink-0 items-center gap-1 border-b px-3 text-[11px] text-muted-foreground">
                    {step.to.length
                      ? step.to.map((k, i) => (
                          <span key={k}>
                            {i > 0 && " › "}
                            {k}
                          </span>
                        ))
                      : "finished"}
                  </div>
                  <div className="min-h-0 flex-1">
                    <SourceView session={session} />
                  </div>
                </div>
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel minSize="10%">
                <div className="flex h-full flex-col">
                  <div className="flex h-8 shrink-0 items-center gap-4 border-b px-3 text-[11px] font-medium uppercase">
                    {(["console", "log"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setBottom(t)}
                        className={cn(
                          "h-full border-b-2 border-transparent",
                          bottom === t ? "border-sky-500 text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {t === "console" ? "Debug console" : `Event log (${cursor + 1})`}
                      </button>
                    ))}
                  </div>
                  <div className="min-h-0 flex-1">
                    {bottom === "console" ? (
                      <ConsoleView session={session} />
                    ) : (
                      <EventLog session={session} />
                    )}
                  </div>
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
        {/* status bar: orange while debugging, like VS Code */}
        <div
          className={cn(
            "flex h-6 shrink-0 items-center gap-4 px-3 text-[11px] text-white",
            running ? "bg-sky-600" : "bg-orange-600",
          )}
        >
          <span>⚙ {running ? "Running…" : `Paused: ${stopReason}`}</span>
          <span>
            Step {cursor} / {session.trace.length - 1}
          </span>
          <span>{(step.at / 1000).toFixed(1)} s into the run</span>
          <span className="ml-auto">F5 continue · F10 over · F11 into · ⇧F11 out · F9 back</span>
        </div>
      </div>
    </TooltipProvider>
  );
}
