// PROTOTYPE variant D — diagram canvas (Stately Inspector / Camunda Cockpit). The whole process is
// one nested diagram; the token sits on the active state, the path to it is outlined, and an
// overlay paints visits or time spent. No panels: controls float over the canvas, a click on a
// state opens its sheet (breakpoint + condition, events to send, move the token here, its visits
// and what it changed), and the data floats in a corner card.

import {
  ArrowDown,
  ArrowRight,
  ArrowUpFromLine,
  ChevronLeft,
  ChevronRight,
  Database,
  MousePointerClick,
  Pause,
  Play,
  Redo2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { VariantProps } from "@/app/main";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { type DebugSession, useSession } from "@/debugger/session";
import { ActorBadge, DataTree, fmtMs, short } from "@/debugger/ui";
import { cn } from "@/lib/utils";
import {
  baseKey,
  eventsOf,
  findNode,
  instanceOf,
  type ProcessNode,
  type Step,
} from "@/process/model";

type Overlay = "none" | "visits" | "time";

/** visits and time spent per base key, up to `cursor` */
function stats(trace: Step[], cursor: number) {
  const visits = new Map<string, number>();
  const time = new Map<string, number>();
  for (let i = 0; i <= cursor; i++) {
    const s = trace[i];
    for (const k of s.entered) visits.set(baseKey(k), (visits.get(baseKey(k)) ?? 0) + 1);
    const dt = (trace[i + 1]?.at ?? s.at) - s.at;
    if (i < cursor) for (const k of s.to) time.set(baseKey(k), (time.get(baseKey(k)) ?? 0) + dt);
  }
  return { visits, time };
}

function NodeBox({
  session,
  node,
  overlay,
  st,
  depth,
}: {
  session: DebugSession;
  node: ProcessNode;
  overlay: Overlay;
  st: ReturnType<typeof stats>;
  depth: number;
}) {
  const { cursor, selected } = useSession(session);
  const step = session.trace[cursor];
  const onPath = step.to.some((k) => baseKey(k) === node.key);
  const isLeafActive = step.to.length > 0 && baseKey(step.to.at(-1) as string) === node.key;
  const bp = session.findBreakpoint("state", node.key);
  const v = st.visits.get(node.key) ?? 0;
  const t = st.time.get(node.key) ?? 0;
  const maxT = Math.max(...st.time.values(), 1);
  const heat = overlay === "time" ? t / maxT : overlay === "visits" ? Math.min(v / 3, 1) : 0;
  const kids = node.children ?? [];
  const horizontal = depth === 0;
  const tr = node.transitions ?? [];
  const back = tr.filter(
    ([f, , to]) =>
      f && to && kids.findIndex((k) => k.key === to) <= kids.findIndex((k) => k.key === f),
  );
  const items = node.perItem
    ? [
        ...new Set(
          session.trace
            .slice(0, cursor + 1)
            .flatMap((s) => s.to.filter((k) => baseKey(k) === node.key).map(instanceOf)),
        ),
      ]
    : [];

  const header = (
    <button
      type="button"
      onClick={() => session.select(node.key)}
      className="flex w-full items-center gap-1.5 text-left"
    >
      {bp && (
        <span
          className={cn(
            "size-2.5 shrink-0 rounded-full",
            bp.enabled ? "bg-red-500" : "border border-red-500",
          )}
        />
      )}
      <span
        className={cn(
          "truncate font-medium",
          kids.length ? "text-xs tracking-wide uppercase" : "text-sm",
        )}
      >
        {node.label}
      </span>
      <ActorBadge actor={node.actor} className="ml-auto" />
      {overlay !== "none" && (v > 0 || t > 0) && (
        <span className="rounded bg-background/80 px-1 font-mono text-[10px]">
          {overlay === "visits" ? `×${v}` : fmtMs(t)}
        </span>
      )}
    </button>
  );

  if (!kids.length)
    return (
      <div
        className={cn(
          "relative w-48 rounded-xl border-2 bg-card p-2 shadow-sm transition-all",
          onPath && "border-amber-500",
          selected === node.key && "outline-2 outline-offset-2 outline-sky-500",
          !v && "border-dashed opacity-60",
        )}
        style={
          heat
            ? {
                backgroundColor: `color-mix(in oklch, var(--color-card), ${overlay === "time" ? "oklch(0.7 0.2 30)" : "oklch(0.6 0.15 250)"} ${Math.round(heat * 60)}%)`,
              }
            : undefined
        }
      >
        {header}
        <button
          type="button"
          onClick={() => session.select(node.key)}
          className="mt-1 line-clamp-2 w-full text-left text-[11px] text-muted-foreground"
        >
          {node.summary}
        </button>
        {isLeafActive && (
          <span className="absolute -top-2.5 -right-2.5 flex size-5 items-center justify-center">
            <span className="absolute size-5 animate-ping rounded-full bg-amber-400/60" />
            <span className="size-3.5 rounded-full border-2 border-background bg-amber-500" />
          </span>
        )}
      </div>
    );

  return (
    <div
      className={cn(
        "rounded-2xl border-2 bg-muted/30 p-3",
        onPath ? "border-amber-500/70" : "border-border",
        selected === node.key && "outline-2 outline-offset-2 outline-sky-500",
        !v && "opacity-60",
      )}
      style={
        heat
          ? {
              backgroundColor: `color-mix(in oklch, transparent, ${overlay === "time" ? "oklch(0.7 0.2 30)" : "oklch(0.6 0.15 250)"} ${Math.round(heat * 25)}%)`,
            }
          : undefined
      }
    >
      {header}
      {node.perItem && (
        <div className="mt-1 flex flex-wrap gap-1">
          {items.map((it) => {
            const live = step.to.includes(`${node.key}#${it}`);
            return (
              <span
                key={it}
                className={cn(
                  "rounded-full border px-1.5 text-[10px]",
                  live ? "border-amber-500 bg-amber-500/15" : "text-muted-foreground",
                )}
              >
                {node.perItem} {it} {live ? "●" : "✓"}
              </span>
            );
          })}
        </div>
      )}
      <div
        className={cn(
          "mt-3 flex gap-2",
          horizontal ? "flex-row items-start" : "flex-col items-center",
        )}
      >
        {kids.map((k, i) => {
          const fwd = tr.find(([f, , to]) => f === k.key && to === kids[i + 1]?.key);
          const exit = !kids[i + 1] && tr.find(([f, , to]) => f === k.key && to === "");
          const label = fwd?.[1] ?? (exit ? exit[1] : undefined);
          return (
            <div
              key={k.key}
              className={cn(
                "flex gap-2",
                horizontal ? "flex-row items-center" : "flex-col items-center",
              )}
            >
              <NodeBox session={session} node={k} overlay={overlay} st={st} depth={depth + 1} />
              {label && (
                <div
                  className={cn(
                    "flex items-center gap-0.5 text-muted-foreground",
                    horizontal ? "flex-col" : "flex-row",
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-[10px]",
                      step.event === label &&
                        "rounded bg-sky-500/20 px-1 text-sky-700 dark:text-sky-300",
                    )}
                  >
                    {label}
                  </span>
                  {horizontal ? (
                    <ArrowRight className="size-4" />
                  ) : (
                    <ArrowDown className="size-4" />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {back.length > 0 && (
        <div className="mt-2 space-y-0.5">
          {back.map(([f, e, to]) => (
            <div
              key={`${f}${e}`}
              className={cn(
                "font-mono text-[10px] text-muted-foreground",
                step.event === e && "text-sky-700 dark:text-sky-300",
              )}
            >
              ↺ {e}: {f} → {to}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StateSheet({ session, nodeKey }: { session: DebugSession; nodeKey: string }) {
  const { cursor } = useSession(session);
  const node = findNode(session.process, nodeKey) as ProcessNode;
  const step = session.trace[cursor];
  const bp = session.findBreakpoint("state", node.key);
  const active = step.to.length > 0 && baseKey(step.to.at(-1) as string) === node.key;
  const visits = session.trace.filter((s) => s.entered.some((k) => baseKey(k) === node.key));
  const events = eventsOf(session.process, node.key);
  const changedHere = session.trace
    .slice(0, cursor + 1)
    .filter((s) => s.from.some((k) => baseKey(k) === node.key) && s.changes.length);
  return (
    <div className="absolute top-3 right-3 bottom-3 z-20 flex w-80 flex-col rounded-xl border bg-background/95 shadow-xl backdrop-blur">
      <div className="flex items-start gap-2 border-b p-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold">{node.label}</span>
            <ActorBadge actor={node.actor} />
          </div>
          <div className="font-mono text-[11px] text-muted-foreground">{node.key}</div>
          <p className="mt-1 text-xs text-muted-foreground">{node.summary}</p>
        </div>
        <button type="button" onClick={() => session.select(undefined)}>
          <X className="size-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-auto p-3 text-xs">
        <section>
          <div className="mb-1 font-medium">Breakpoint on entry</div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={bp ? "destructive" : "outline"}
              className="h-7"
              onClick={() => session.toggleBreakpoint("state", node.key)}
            >
              {bp ? "Remove" : "Add"}
            </Button>
            {bp && (
              <Input
                className="h-7 font-mono text-xs"
                placeholder="condition, e.g. passages < 10"
                value={bp.condition}
                onChange={(e) => session.updateBreakpoint(bp.id, { condition: e.target.value })}
              />
            )}
          </div>
        </section>
        {events.length > 0 && (
          <section>
            <div className="mb-1 font-medium">
              Events {active ? "(active: send one)" : "it can fire"}
            </div>
            <div className="flex flex-wrap gap-1">
              {events.map((e) => (
                <Button
                  key={e.event}
                  size="sm"
                  variant="secondary"
                  className="h-6 font-mono text-[11px]"
                  disabled={!active}
                  onClick={() => session.sendEvent(e.event)}
                >
                  {e.event} → {e.to}
                </Button>
              ))}
            </div>
          </section>
        )}
        {!active && !node.children && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 w-full"
            onClick={() => session.moveToken(node.key)}
          >
            <MousePointerClick className="size-3.5" /> Move the token here (stub)
          </Button>
        )}
        <section>
          <div className="mb-1 font-medium">Visits ({visits.length})</div>
          {visits.map((s) => (
            <button
              type="button"
              key={s.index}
              onClick={() => session.jumpTo(s.index)}
              className={cn(
                "flex w-full items-center gap-2 rounded px-1 py-0.5 text-left hover:bg-accent",
                s.index > cursor && "opacity-40",
                s.index === cursor && "bg-amber-500/15",
              )}
            >
              <span className="font-mono text-muted-foreground">#{s.index}</span>
              <span className="font-mono">{s.event}</span>
              <span className="ml-auto text-muted-foreground">{fmtMs(s.at)}</span>
            </button>
          ))}
        </section>
        {changedHere.length > 0 && (
          <section>
            <div className="mb-1 font-medium">What it changed</div>
            {changedHere.flatMap((s) =>
              s.changes.map((c) => (
                <div key={`${s.index}${c.key}`} className="font-mono">
                  <span className="text-muted-foreground">#{s.index}</span> {c.key} ={" "}
                  {short(c.after)}
                </div>
              )),
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export function CanvasVariant({ session }: VariantProps) {
  const { cursor, running, selected, stopReason } = useSession(session);
  const [overlay, setOverlay] = useState<Overlay>("none");
  const [zoom, setZoom] = useState(0.9);
  const [dataOpen, setDataOpen] = useState(false);
  const st = useMemo(() => stats(session.trace, cursor), [session, cursor]);
  const step = session.step;

  return (
    <div className="relative h-full overflow-hidden bg-[radial-gradient(circle,var(--color-border)_1px,transparent_1px)] [background-size:18px_18px]">
      <div className="h-full overflow-auto">
        <div className="w-max origin-top-left p-16 pt-20" style={{ transform: `scale(${zoom})` }}>
          <NodeBox session={session} node={session.process} overlay={overlay} st={st} depth={0} />
        </div>
      </div>

      {/* floating controls */}
      <div className="absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border bg-background/95 px-2 py-1 shadow-lg backdrop-blur">
        <button
          type="button"
          className="rounded-full p-1 hover:bg-accent"
          onClick={session.stepBack}
          title="back (F9)"
        >
          <ChevronLeft className="size-4" />
        </button>
        <button
          type="button"
          className="rounded-full bg-primary p-1.5 text-primary-foreground"
          onClick={running ? session.pause : session.continue}
          title="F5"
        >
          {running ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
        <button
          type="button"
          className="rounded-full p-1 hover:bg-accent"
          onClick={session.stepInto}
          title="next event (F11)"
        >
          <ChevronRight className="size-4" />
        </button>
        <button
          type="button"
          className="rounded-full p-1 hover:bg-accent"
          onClick={session.stepOver}
          title="over (F10)"
        >
          <Redo2 className="size-4" />
        </button>
        <button
          type="button"
          className="rounded-full p-1 hover:bg-accent"
          onClick={session.stepOut}
          title="out (⇧F11)"
        >
          <ArrowUpFromLine className="size-4" />
        </button>
        <span className="mx-2 h-5 w-px bg-border" />
        <span className="font-mono text-xs">
          #{cursor} <span className="text-amber-700 dark:text-amber-300">{step.event}</span>
        </span>
        <ActorBadge actor={step.actor} />
        <span className="text-[11px] text-muted-foreground">
          {running ? "running" : stopReason}
        </span>
      </div>

      {/* overlay + zoom */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-lg border bg-background/95 p-1 shadow">
        <ToggleGroup
          type="single"
          size="sm"
          value={overlay}
          onValueChange={(v) => v && setOverlay(v as Overlay)}
        >
          <ToggleGroupItem value="none" className="h-6 px-2 text-[11px]">
            plain
          </ToggleGroupItem>
          <ToggleGroupItem value="visits" className="h-6 px-2 text-[11px]">
            visits
          </ToggleGroupItem>
          <ToggleGroupItem value="time" className="h-6 px-2 text-[11px]">
            time
          </ToggleGroupItem>
        </ToggleGroup>
        <button type="button" onClick={() => setZoom((z) => Math.max(0.4, z - 0.1))}>
          <ZoomOut className="size-4" />
        </button>
        <button type="button" onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))}>
          <ZoomIn className="size-4" />
        </button>
      </div>

      {step.note && (
        <div className="absolute top-14 left-1/2 z-10 -translate-x-1/2 rounded-md border border-amber-500/50 bg-amber-50 px-3 py-1 text-xs text-amber-900 shadow dark:bg-amber-950 dark:text-amber-100">
          {step.note}
        </div>
      )}

      {/* data card */}
      <div className="absolute bottom-3 left-3 z-10 w-80 rounded-xl border bg-background/95 shadow-lg backdrop-blur">
        <button
          type="button"
          className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium"
          onClick={() => setDataOpen(!dataOpen)}
        >
          <Database className="size-3.5" /> Process data
          <span className="ml-auto text-muted-foreground">
            {step.changes.length ? `${step.changes.length} changed` : ""}
          </span>
        </button>
        {dataOpen && (
          <div className="max-h-72 overflow-auto border-t py-1">
            <DataTree data={step.data} changed={new Set(step.changes.map((c) => c.key))} />
          </div>
        )}
      </div>

      {selected && findNode(session.process, selected) && (
        <StateSheet session={session} nodeKey={selected} />
      )}
    </div>
  );
}
