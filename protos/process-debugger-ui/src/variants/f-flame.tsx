// PROTOTYPE variant F — flame tracks over a multi-process run (a profiler's flame chart crossed
// with a debugger). Top: one track per process instance (see f-flame-tracks.tsx). Bottom:
//   left    the State view (f-state-view.tsx): processes and states as one tree, beside the picked
//           state and the chart of its sub-states; or the event log
//   right   the DevTools-style debug panel for the focused process: commands, watch, breakpoints,
//           scope, spawn/event breakpoints
// Several recorded runs show how the tracks differ with the execution path.

import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  CircleDot,
  GitFork,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ActorBadge, DataTree, fmtMs, short } from "@/debugger/ui";
import { cn } from "@/lib/utils";
import { DEFINITIONS } from "@/live/catalog";
import { RUNS } from "@/multi/product-report-runs";
import { MultiSession, useMulti } from "@/multi/session";
import { findNode, walk } from "@/process/model";
import { ExecutionBar, LivePane, RunSelect } from "./f-execution";
import { FlameTracks, type Scale } from "./f-flame-tracks";
import { StateView } from "./f-state-view";

/** One session for the page: switching variants keeps it. */
const multi = new MultiSession([...RUNS, ...DEFINITIONS]);

function useMultiKeys(session: MultiSession) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F5") session.state.running ? session.pause() : session.continue();
      else if (e.key === "F10") session.stepOver();
      else if (e.key === "F11" && e.shiftKey) session.stepOut();
      else if (e.key === "F11") session.stepInto();
      else if (e.key === "F9") session.stepBack();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [session]);
}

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
        <ChevronRight className={cn("size-3 transition-transform", open && "rotate-90")} />
        {title}
        <span className="ml-auto font-normal text-muted-foreground">{extra}</span>
      </button>
      {open && <div className="py-1">{children}</div>}
    </div>
  );
}

function Btn({
  onClick,
  title,
  children,
  disabled,
}: {
  onClick: () => void;
  title: string;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className="rounded p-1 text-sky-600 hover:bg-accent disabled:opacity-30 dark:text-sky-400"
    >
      {children}
    </button>
  );
}

// ── left: event log ─────────────────────────────────────────────────────────────────────────

function LogPanel({ session }: { session: MultiSession }) {
  const { run, cursor } = useMulti(session);
  const [onlyFocus, setOnlyFocus] = useState(false);
  const focus = session.focus();
  const row = useRef<HTMLTableRowElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: follow the cursor
  useEffect(() => {
    row.current?.scrollIntoView({ block: "nearest" });
  }, [cursor]);
  const steps = run.steps.filter((s) => !onlyFocus || s.instance === focus);
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-7 shrink-0 items-center gap-2 border-b px-2 text-xs text-muted-foreground">
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={onlyFocus}
            onChange={(e) => setOnlyFocus(e.target.checked)}
          />{" "}
          only {run.defs[run.instances[focus].def].label}
        </label>
        <span className="ml-auto">
          {cursor + 1} / {run.steps.length} events
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full text-xs">
          <tbody>
            {steps.map((s) => {
              const inst = run.instances[s.instance];
              return (
                <tr
                  key={s.index}
                  ref={s.index === cursor ? row : undefined}
                  onClick={() => session.jumpTo(s.index)}
                  className={cn(
                    "cursor-pointer border-b hover:bg-accent",
                    s.index === cursor && "bg-amber-500/15",
                    s.index > cursor && "opacity-40",
                  )}
                >
                  <td className="w-10 pl-2 font-mono text-muted-foreground">#{s.index}</td>
                  <td className="w-14 font-mono text-muted-foreground">{fmtMs(s.at)}</td>
                  <td className="w-40 truncate">
                    <button
                      type="button"
                      className="hover:underline"
                      onClick={(e) => {
                        e.stopPropagation();
                        session.pin(s.instance);
                      }}
                    >
                      {run.defs[inst.def].label}
                      {inst.item && (
                        <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                          {inst.item}
                        </span>
                      )}
                    </button>
                  </td>
                  <td className="font-mono">
                    {s.event} <ActorBadge actor={s.actor} />
                    {s.spawned.length > 0 && (
                      <span className="ml-1 text-violet-600 dark:text-violet-300">
                        <GitFork className="inline size-3" /> {s.spawned.length}
                      </span>
                    )}
                  </td>
                  <td className="truncate pr-2 text-muted-foreground">
                    {s.note ?? s.changes.map((c) => `${c.key} = ${short(c.after)}`).join(", ")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── right: debug panel ────────────────────────────────────────────────────────────────────────

function Watches({ session }: { session: MultiSession }) {
  const { watches } = useMulti(session);
  const [draft, setDraft] = useState("");
  return (
    <div className="font-mono text-xs">
      {watches.map((w, i) => {
        const r = session.watchValue(w);
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: the same expression may be watched twice
          <div
            key={`${w}-${i}`}
            className="group flex items-center gap-1 px-2 leading-5 hover:bg-accent"
          >
            <span className="text-purple-700 dark:text-purple-300">{w}</span>:
            <span className={cn("min-w-0 flex-1 truncate", r.error && "text-muted-foreground")}>
              {r.error ? "<not available>" : short(r.value)}
            </span>
            <button
              type="button"
              className="opacity-0 group-hover:opacity-100"
              onClick={() => session.removeWatch(i)}
            >
              <X className="size-3" />
            </button>
          </div>
        );
      })}
      <form
        className="flex items-center gap-1 px-2"
        onSubmit={(e) => {
          e.preventDefault();
          session.addWatch(draft);
          setDraft("");
        }}
      >
        <Plus className="size-3 text-muted-foreground" />
        <input
          className="h-5 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
          placeholder="add expression"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </form>
    </div>
  );
}

function Breakpoints({ session }: { session: MultiSession }) {
  const { breakpoints, run } = useMulti(session);
  if (!breakpoints.length)
    return (
      <p className="px-2 text-xs text-muted-foreground">
        Click a state's dot on the chart, or tick a spawn / event below.
      </p>
    );
  return (
    <div className="text-xs">
      {breakpoints.map((bp) => (
        <div key={bp.id} className="group flex items-center gap-1.5 px-2 py-0.5 hover:bg-accent">
          <Checkbox
            checked={bp.enabled}
            onCheckedChange={(v) => session.updateBreakpoint(bp.id, { enabled: v === true })}
            className="size-3.5"
          />
          <span className="truncate">
            {bp.kind === "spawn" ? (
              <>
                spawn <b>{run.defs[bp.target]?.label}</b>
              </>
            ) : bp.kind === "event" ? (
              <>
                {run.defs[bp.def]?.label} on <span className="font-mono">{bp.target}</span>
              </>
            ) : (
              <>
                {run.defs[bp.def]?.label} › <b>{findNode(run.defs[bp.def], bp.target)?.label}</b>
              </>
            )}
          </span>
          <input
            className="ml-auto h-5 w-24 rounded-sm border bg-transparent px-1 font-mono text-[11px] outline-none placeholder:text-muted-foreground/60"
            placeholder="condition"
            value={bp.condition}
            onChange={(e) => session.updateBreakpoint(bp.id, { condition: e.target.value })}
          />
          <button
            type="button"
            className="opacity-0 group-hover:opacity-100"
            onClick={() => session.removeBreakpoint(bp.id)}
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

function SpawnAndEventBreakpoints({ session }: { session: MultiSession }) {
  const { run } = useMulti(session);
  const childDefs = [
    ...new Set(
      Object.values(run.defs).flatMap((d) =>
        walk(d).flatMap(({ node }) => (node.spawns ? [node.spawns] : [])),
      ),
    ),
  ];
  return (
    <div className="space-y-1 px-2 text-xs">
      <div className="text-[11px] font-semibold text-muted-foreground">
        When a process is spawned
      </div>
      {childDefs.map((d) => (
        <div key={d} className="flex items-center gap-1.5">
          <Checkbox
            id={`sp-${d}`}
            className="size-3.5"
            checked={!!session.findBreakpoint("spawn", "*", d)}
            onCheckedChange={() => session.toggleBreakpoint("spawn", "*", d)}
          />
          <label htmlFor={`sp-${d}`}>{run.defs[d].label}</label>
        </div>
      ))}
      {Object.values(run.defs).map((def) => {
        const events = [
          ...new Set(walk(def).flatMap(({ node }) => (node.transitions ?? []).map((t) => t[1]))),
        ].filter((e) => e !== "*");
        return (
          <details key={def.key}>
            <summary className="cursor-pointer text-[11px] font-semibold text-muted-foreground">
              Events of {def.label}
            </summary>
            {events.map((e) => (
              <div key={e} className="flex items-center gap-1.5 pl-3 font-mono">
                <Checkbox
                  id={`ev-${def.key}-${e}`}
                  className="size-3.5"
                  checked={!!session.findBreakpoint("event", def.key, e)}
                  onCheckedChange={() => session.toggleBreakpoint("event", def.key, e)}
                />
                <label htmlFor={`ev-${def.key}-${e}`}>{e}</label>
              </div>
            ))}
          </details>
        );
      })}
    </div>
  );
}

function DebugPanel({ session }: { session: MultiSession }) {
  const { run, cursor, running, stopReason } = useMulti(session);
  const focus = session.focus();
  const inst = run.instances[focus];
  const snap = session.snapshot();
  const step = cursor >= 0 ? run.steps[cursor] : undefined;
  const mine = step?.instance === focus ? step.changes : [];
  const changed = new Set(mine.map((c) => c.key));
  const last = cursor === run.steps.length - 1 && !session.live;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-0.5 border-b px-1 py-0.5">
        {running ? (
          <Btn onClick={session.pause} title="Pause (F5)">
            <Pause className="size-4" />
          </Btn>
        ) : (
          <Btn onClick={session.continue} title="Continue (F5)" disabled={last}>
            <Play className="size-4" />
          </Btn>
        )}
        <Btn
          onClick={session.stepOver}
          title="Step over: the next event of the focused process, its children run (F10)"
          disabled={last}
        >
          <Redo2 className="size-4" />
        </Btn>
        <Btn
          onClick={session.stepInto}
          title="Step into: the next event of any process (F11)"
          disabled={last}
        >
          <ArrowDown className="size-4" />
        </Btn>
        <Btn
          onClick={session.stepOut}
          title="Step out: until the focused process leaves its parent state (⇧F11)"
          disabled={last}
        >
          <ArrowUp className="size-4" />
        </Btn>
        <span className="mx-1 h-4 w-px bg-border" />
        <Btn onClick={session.stepBack} title="Step back (F9)" disabled={cursor < 0}>
          <Undo2 className="size-4" />
        </Btn>
        <Btn onClick={session.restart} title="Restart: before the first event">
          <RotateCcw className="size-4" />
        </Btn>
      </div>
      <div
        className={cn(
          "border-b px-2 py-1 text-xs",
          running ? "bg-sky-500/10" : "bg-amber-100/60 dark:bg-amber-900/30",
        )}
      >
        <span className="font-medium">{running ? "Running" : "Paused"}</span>{" "}
        <span className="text-muted-foreground">{running ? "" : `on ${stopReason}`}</span>
        {step && (
          <div className="mt-0.5 font-mono text-[11px]">
            #{step.index} {run.defs[run.instances[step.instance].def].label}
            {run.instances[step.instance].item ? ` ${run.instances[step.instance].item}` : ""}:{" "}
            {step.event}
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <LivePane session={session} />
        <Pane title="Watch" extra={`in ${run.defs[inst.def].label}`}>
          <Watches session={session} />
        </Pane>
        <Pane title="Breakpoints">
          <Breakpoints session={session} />
        </Pane>
        <Pane
          title="Scope"
          extra={`${run.defs[inst.def].label}${inst.item ? ` ${inst.item}` : ""}`}
        >
          {mine.length > 0 && (
            <>
              <div className="px-2 text-[11px] font-semibold">This step</div>
              <DataTree
                data={Object.fromEntries(mine.map((c) => [c.key, c.after]))}
                changed={changed}
              />
            </>
          )}
          <div className="px-2 text-[11px] font-semibold">Process data</div>
          <DataTree data={snap.data[focus] ?? {}} changed={changed} />
          {inst.parent && (
            <>
              <div className="mt-1 px-2 text-[11px] font-semibold text-muted-foreground">
                Parent: {run.defs[run.instances[inst.parent].def].label}
              </div>
              <DataTree data={snap.data[inst.parent] ?? {}} />
            </>
          )}
        </Pane>
        <Pane title="Spawn & event breakpoints" defaultOpen={false}>
          <SpawnAndEventBreakpoints session={session} />
        </Pane>
      </div>
    </div>
  );
}

// ── the variant ───────────────────────────────────────────────────────────────────────────────

export function FlameVariant() {
  const session = multi;
  const { run, cursor, pinned, selectedPath } = useMulti(session);
  const [scale, setScale] = useState<Scale>("time");
  const [ghost, setGhost] = useState(false);
  const [bottomLeft, setBottomLeft] = useState<"states" | "log">("states");
  useMultiKeys(session);
  // picking a track, block or state shows it in the State view
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new pick in the same process counts too
  useEffect(() => {
    if (pinned) setBottomLeft("states");
  }, [pinned, selectedPath]);
  const step = cursor >= 0 ? run.steps[cursor] : undefined;
  const alive = Object.values(run.instances).filter((i) => session.alive(i)).length;

  return (
    <div className="flex h-full flex-col bg-background text-foreground">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b px-3 text-xs">
        <CircleDot className="size-4 text-red-500" />
        <RunSelect session={session} />
        <ExecutionBar session={session} />
        <span className="text-muted-foreground">
          {run.id.startsWith("def:") && "a description: explore its states, or execute it · "}
          {alive} / {Object.keys(run.instances).length} processes · {fmtMs(step?.at ?? 0)} of{" "}
          {fmtMs(run.duration)}
        </span>
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          className="ml-auto"
          value={scale}
          onValueChange={(v) => v && setScale(v as Scale)}
        >
          <ToggleGroupItem value="time" className="h-7 px-2 text-xs">
            wall time
          </ToggleGroupItem>
          <ToggleGroupItem value="events" className="h-7 px-2 text-xs">
            per event
          </ToggleGroupItem>
        </ToggleGroup>
        <label className="flex items-center gap-1 text-muted-foreground">
          <input type="checkbox" checked={ghost} onChange={(e) => setGhost(e.target.checked)} />{" "}
          ghost the future
        </label>
        <span className="text-muted-foreground">
          wheel zoom · drag pan · ⇧wheel scroll · W/S/A/D
        </span>
      </div>
      <ResizablePanelGroup orientation="vertical" className="min-h-0 flex-1">
        <ResizablePanel defaultSize="50%" minSize="20%">
          <FlameTracks session={session} scale={scale} ghost={ghost} />
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel minSize="25%">
          <ResizablePanelGroup orientation="horizontal">
            <ResizablePanel defaultSize="70%" minSize="30%">
              <div className="flex h-full flex-col">
                <div className="flex h-7 shrink-0 items-center gap-3 border-b px-2 text-xs">
                  {(["states", "log"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setBottomLeft(t)}
                      className={cn(
                        "h-full border-b-2 border-transparent capitalize",
                        bottomLeft === t ? "border-sky-500" : "text-muted-foreground",
                      )}
                    >
                      {t === "states" ? "States" : "Event log"}
                    </button>
                  ))}
                </div>
                <div className="min-h-0 flex-1">
                  {bottomLeft === "states" ? (
                    <StateView session={session} />
                  ) : (
                    <LogPanel session={session} />
                  )}
                </div>
              </div>
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel defaultSize="30%" minSize="18%">
              <DebugPanel session={session} />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
