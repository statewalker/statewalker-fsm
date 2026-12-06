// PROTOTYPE variant E — timeline (Temporal event history + a profiler's flame chart). Time runs left
// to right; one lane per level of the hierarchy (L0 process … L3 sub-steps), each state a bar for
// as long as it was active. The playhead is the debugger's position: click the ruler or a bar to
// move it. Event diamonds sit above the lanes. Below: the picked bar (what happened while that state
// was active) and the data at the playhead. Scale by wall time (where did time go?) or by event
// (what happened?).

import { ArrowUpFromLine, ChevronLeft, ChevronRight, Pause, Play, Redo2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { VariantProps } from "@/app/main";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useSession } from "@/debugger/session";
import { ACTOR_CLASS, ACTOR_FILL, ActorBadge, DataTree, fmtMs, short } from "@/debugger/ui";
import { cn } from "@/lib/utils";
import { type Actor, baseKey, findNode, type Step } from "@/process/model";

interface Span {
  key: string;
  depth: number;
  /** step indexes: entered at `from`, left at `to` (exclusive end of activity) */
  from: number;
  to: number;
}

function spansOf(trace: Step[]): Span[] {
  const out: Span[] = [];
  const open = new Map<number, Span>();
  for (const s of trace) {
    for (let d = s.to.length; d < 8; d++) {
      const sp = open.get(d);
      if (sp) {
        sp.to = s.index;
        open.delete(d);
      }
    }
    s.to.forEach((k, d) => {
      const sp = open.get(d);
      if (sp && sp.key === k && !s.entered.includes(k)) return;
      if (sp) sp.to = s.index;
      const next = { key: k, depth: d, from: s.index, to: trace.length - 1 };
      open.set(d, next);
      out.push(next);
    });
  }
  return out;
}

const LANE = 30;

export function TimelineVariant({ session }: VariantProps) {
  const { cursor, running, stopReason } = useSession(session);
  const trace = session.trace;
  const spans = useMemo(() => spansOf(trace), [trace]);
  const [scale, setScale] = useState<"time" | "events">("time");
  const [zoom, setZoom] = useState(1);
  const [picked, setPicked] = useState<Span>();
  const step = session.step;
  const total = trace.at(-1)?.at ?? 1;
  const width = 1400 * zoom;
  const x = (i: number) =>
    scale === "time" ? (trace[i].at / total) * width : (i / (trace.length - 1)) * width;
  const lanes = Math.max(...spans.map((s) => s.depth)) + 1;
  const sel =
    picked ??
    spans.filter((s) => s.from <= cursor && cursor < s.to).sort((a, b) => b.depth - a.depth)[0];

  const jumpToX = (px: number) => {
    let best = 0;
    for (let i = 0; i < trace.length; i++) if (x(i) <= px) best = i;
    session.jumpTo(best);
  };

  const during = sel ? trace.slice(sel.from + 1, sel.to + 1) : [];
  const node = sel ? findNode(session.process, sel.key) : undefined;

  return (
    <div className="flex h-full flex-col bg-background text-foreground">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b px-3 text-xs">
        <span className="text-sm font-semibold">Product report</span>
        <span className="text-muted-foreground">run 2026-11-30 14:02 · {fmtMs(total)}</span>
        <div className="ml-4 flex items-center gap-0.5">
          <button
            type="button"
            className="rounded p-1 hover:bg-accent"
            onClick={session.stepBack}
            title="back (F9)"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            className="rounded p-1 hover:bg-accent"
            onClick={running ? session.pause : session.continue}
            title="F5"
          >
            {running ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button
            type="button"
            className="rounded p-1 hover:bg-accent"
            onClick={session.stepInto}
            title="next event (F11)"
          >
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            className="rounded p-1 hover:bg-accent"
            onClick={session.stepOver}
            title="over (F10)"
          >
            <Redo2 className="size-4" />
          </button>
          <button
            type="button"
            className="rounded p-1 hover:bg-accent"
            onClick={session.stepOut}
            title="out (⇧F11)"
          >
            <ArrowUpFromLine className="size-4" />
          </button>
        </div>
        <span className="font-mono">
          #{cursor} {step.event} · {fmtMs(step.at)}
        </span>
        <span className="text-muted-foreground">{running ? "running" : stopReason}</span>
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          className="ml-auto"
          value={scale}
          onValueChange={(v) => v && setScale(v as "time" | "events")}
        >
          <ToggleGroupItem value="time" className="h-7 px-2 text-xs">
            wall time
          </ToggleGroupItem>
          <ToggleGroupItem value="events" className="h-7 px-2 text-xs">
            per event
          </ToggleGroupItem>
        </ToggleGroup>
        <input
          type="range"
          min={0.5}
          max={4}
          step={0.25}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="w-24"
          title="zoom"
        />
      </div>

      {/* chart */}
      <div className="flex min-h-0 flex-[3] border-b">
        <div className="w-28 shrink-0 border-r bg-muted/30 pt-14 text-[11px] text-muted-foreground">
          {Array.from({ length: lanes }, (_, d) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: lanes are levels
            <div key={d} className="flex items-center px-2" style={{ height: LANE }}>
              L{d} · {["process", "stage", "step", "sub-step"][d] ?? "level"}
            </div>
          ))}
        </div>
        <div className="min-w-0 flex-1 overflow-auto">
          <div className="relative" style={{ width: width + 40, height: 56 + lanes * LANE + 20 }}>
            {/* ruler */}
            <button
              type="button"
              className="absolute inset-x-0 top-0 h-6 cursor-pointer border-b bg-muted/30"
              onClick={(e) => jumpToX(e.clientX - e.currentTarget.getBoundingClientRect().left - 8)}
              title="click to move the playhead"
            >
              {Array.from({ length: 11 }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: ticks
                <span
                  key={i}
                  className="absolute top-1 font-mono text-[10px] text-muted-foreground"
                  style={{ left: 8 + (i / 10) * width }}
                >
                  {scale === "time"
                    ? fmtMs(Math.round((total * i) / 10))
                    : `#${Math.round(((trace.length - 1) * i) / 10)}`}
                </span>
              ))}
            </button>
            {/* events */}
            {trace.map((s) => (
              <button
                type="button"
                key={s.index}
                onClick={() => session.jumpTo(s.index)}
                title={`#${s.index} ${s.event} (${s.actor})${s.note ? ` — ${s.note}` : ""}`}
                className={cn(
                  "absolute top-8 size-3 rotate-45 border border-background",
                  ACTOR_FILL[s.actor],
                  session.hitAt(s.index) && "ring-2 ring-red-500",
                  s.index > cursor && "opacity-30",
                )}
                style={{ left: 8 + x(s.index) - 6 }}
              />
            ))}
            {/* spans */}
            {spans.map((sp) => {
              const n = findNode(session.process, sp.key);
              const left = 8 + x(sp.from);
              const w = Math.max(x(sp.to) - x(sp.from), 3);
              const active = sp.from <= cursor && cursor < sp.to;
              const future = sp.from > cursor;
              const bp = session.findBreakpoint("state", baseKey(sp.key));
              return (
                <button
                  type="button"
                  key={`${sp.key}-${sp.from}`}
                  onClick={() => setPicked(sp)}
                  onDoubleClick={() => session.jumpTo(sp.from)}
                  title={`${n?.label} · ${fmtMs(trace[sp.to].at - trace[sp.from].at)} · double-click to jump to its entry`}
                  className={cn(
                    "absolute overflow-hidden rounded-sm border px-1 text-left text-[11px] whitespace-nowrap",
                    ACTOR_CLASS[(n?.actor ?? "system") as Actor],
                    active && "border-amber-500 ring-1 ring-amber-500",
                    future && "opacity-30",
                    sel === sp && "outline-2 outline-sky-500",
                    bp && "border-l-4 border-l-red-500",
                  )}
                  style={{ left, width: w, top: 56 + sp.depth * LANE + 2, height: LANE - 4 }}
                >
                  {n?.label}
                  {sp.key.includes("#") && (
                    <span className="opacity-70"> · {sp.key.split("#")[1]}</span>
                  )}
                </button>
              );
            })}
            {/* playhead */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-red-500"
              style={{ left: 8 + x(cursor) }}
            >
              <span className="absolute -top-0 -left-1.5 size-3.5 rounded-full bg-red-500" />
            </div>
          </div>
        </div>
      </div>

      {/* details */}
      <div className="flex min-h-0 flex-[2]">
        <div className="min-w-0 flex-1 overflow-auto border-r p-3 text-xs">
          {sel && node ? (
            <>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{node.label}</span>
                {sel.key.includes("#") && (
                  <span className="rounded bg-muted px-1 font-mono">{sel.key.split("#")[1]}</span>
                )}
                <ActorBadge actor={node.actor} />
                <span className="text-muted-foreground">
                  L{sel.depth} · {fmtMs(trace[sel.to].at - trace[sel.from].at)} · steps #{sel.from}
                  –#{sel.to}
                </span>
                <button
                  type="button"
                  className={cn(
                    "ml-auto rounded border px-2 py-0.5",
                    session.findBreakpoint("state", baseKey(sel.key)) &&
                      "border-red-500 text-red-600",
                  )}
                  onClick={() => session.toggleBreakpoint("state", baseKey(sel.key))}
                >
                  {session.findBreakpoint("state", baseKey(sel.key))
                    ? "● breakpoint on entry"
                    : "○ break on entry"}
                </button>
              </div>
              <p className="mt-1 text-muted-foreground">{node.summary}</p>
              <table className="mt-3 w-full">
                <tbody>
                  <tr
                    className="cursor-pointer hover:bg-accent"
                    onClick={() => session.jumpTo(sel.from)}
                  >
                    <td className="w-10 font-mono text-muted-foreground">#{sel.from}</td>
                    <td className="font-mono text-emerald-700 dark:text-emerald-400">
                      entered by {trace[sel.from].event}
                    </td>
                    <td />
                  </tr>
                  {during.map((s) => (
                    <tr
                      key={s.index}
                      className={cn(
                        "cursor-pointer hover:bg-accent",
                        s.index === cursor && "bg-amber-500/15",
                        s.index > cursor && "opacity-40",
                      )}
                      onClick={() => session.jumpTo(s.index)}
                    >
                      <td className="font-mono text-muted-foreground">#{s.index}</td>
                      <td className="font-mono">
                        {s.event} <ActorBadge actor={s.actor} />
                      </td>
                      <td className="text-muted-foreground">
                        {s.changes.map((c) => `${c.key} = ${short(c.after)}`).join(", ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="text-muted-foreground">Click a bar.</p>
          )}
        </div>
        <div className="w-[34%] min-w-72 overflow-auto p-2">
          <div className="mb-1 px-1 text-[11px] font-semibold text-muted-foreground uppercase">
            Data at the playhead
          </div>
          <DataTree data={step.data} changed={new Set(step.changes.map((c) => c.key))} />
        </div>
      </div>
    </div>
  );
}
