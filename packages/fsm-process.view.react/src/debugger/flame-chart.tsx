// The Timeline as a flame chart: one track per instance, each visit of a state a bar from when it
// was entered to when it was left, nested states stacked under their parents like call frames;
// at scale the child tracks of a group are summed up in one row ("Leaf ×120"). A bar picks its
// state; a double click moves the cursor to the step that entered it. SVG, sized by its tracks.
// Zoomable: the zoom in, out and reset buttons, Ctrl/⌘ + wheel around the pointer, a pinch on a
// touch screen; a drag (one finger) or a horizontal (or Shift) wheel pans. Labels are fitted to
// their bars and laid out per row so none overlaps another: where they would, the earlier label
// stays and zooming in shows the rest (each bar's tooltip keeps the full name). An axis on top
// reads the window in real time, or in events (one equal step per visit's start or end).
import {
  DEBUGGER_ACTIONS,
  isStamp,
  stampTime,
  type TimelineGroup,
  type TimelineVisit,
} from "@statewalker/fsm-process.core";
import { Button, cn } from "@statewalker/ui.view.shadcn";
import { RotateCcwIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChartFrame } from "../ui/chart-frame.tsx";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group.tsx";
import { Toolbar } from "../ui/toolbar.tsx";
import type { ComponentProps } from "../view-renderer/index.ts";
import { act, PanelEmpty, PanelShell, usePanelModel } from "./common.tsx";

const A = DEBUGGER_ACTIONS.timeline;
const BAR = 18;
const GAP = 6;
const LABEL = 150;
const WIDTH = 900;
/** The axis band on top of the tracks. */
const AXIS = 22;
/** The plot's right edge, in viewBox units. */
const RIGHT = WIDTH - 10;
/** The most a window can be zoomed in: a 1/MAX_ZOOM share of the run's span. */
const MAX_ZOOM = 64;
/** An approximate character width at a font size, in viewBox units (Inter-like sans). */
const charWidth = (fontSize: number) => fontSize * 0.6;

/**
 * The label that fits `width` viewBox units at `fontSize`: the whole text, the text cut with
 * "…" when at least three characters fit, or nothing.
 */
export function fitLabel(text: string, width: number, fontSize: number): string {
  const fits = Math.floor(width / charWidth(fontSize));
  if (fits >= text.length) return text;
  if (fits >= 4) return `${text.slice(0, fits - 1)}…`;
  return "";
}

/** A label to place: where its bar starts and how wide the bar is, in viewBox units. */
export type LabelSlot = { key: string; text: string; x: number; width: number };

/**
 * The labels of one row of bars, laid out left to right so none overlaps another. Each label is
 * fitted to its own bar (whole, or cut with "…"); a bar too short for even that lets its label
 * run past its end, at its shortest. A label that would still overlap the one before it is left
 * out: the earlier label stays, and zooming in brings the hidden one back.
 */
export function layoutLabels(slots: LabelSlot[], fontSize: number): Map<string, string> {
  const out = new Map<string, string>();
  const w = charWidth(fontSize);
  let end = Number.NEGATIVE_INFINITY;
  for (const slot of [...slots].sort((a, b) => a.x - b.x)) {
    const start = slot.x + 3;
    let text = fitLabel(slot.text, slot.width - 6, fontSize);
    if (!text) text = slot.text.length <= 4 ? slot.text : `${slot.text.slice(0, 3)}…`;
    if (start < end + w) continue; // the label before it is still there
    out.set(slot.key, text);
    end = start + text.length * w;
  }
  return out;
}

/** How the timeline spreads time: real time, or one equal step per event (a visit's start or end). */
export type TimelineScale = "time" | "events";

/**
 * The share (0…1) of the run's span a time sits at, on a scale: in real time, its offset in the
 * span; in events, its rank among the event times (`events`, sorted), interpolated in between.
 */
export function shareOf(t: number, scale: TimelineScale, t0: number, t1: number, events: number[]) {
  if (scale === "time" || events.length < 2) return (t - t0) / (t1 - t0 || 1);
  if (t <= events[0]) return 0;
  const last = events.length - 1;
  if (t >= events[last]) return 1;
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (events[mid] <= t) lo = mid;
    else hi = mid;
  }
  return (lo + (t - events[lo]) / (events[hi] - events[lo] || 1)) / last;
}

/** A step of 1, 2 or 5 × 10ⁿ nearest to `span / count`. */
function niceStep(span: number, count: number) {
  const raw = span / count;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  // the nearest of 1, 2, 5 and 10 × 10ⁿ (on a log scale)
  return [1, 2, 5, 10]
    .map((m) => m * pow)
    .reduce((best, step) =>
      Math.abs(Math.log(step / raw)) < Math.abs(Math.log(best / raw)) ? step : best,
    );
}

/** A duration for an axis: "250 ms", "12.5 s", "3:05" (minutes). */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${+(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`;
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** The axis ticks of a window, as shares of the run's span and their labels. */
export function axisTicks(
  scale: TimelineScale,
  view: { from: number; to: number },
  t0: number,
  t1: number,
  events: number[],
  count = 8,
): { share: number; label: string }[] {
  const out: { share: number; label: string }[] = [];
  if (scale === "time" || events.length < 2) {
    const span = t1 - t0 || 1;
    const a = view.from * span;
    const b = view.to * span;
    const step = Math.max(1, niceStep(b - a, count));
    for (let ms = Math.ceil(a / step) * step; ms <= b + 1e-9; ms += step) {
      out.push({ share: ms / span, label: formatDuration(ms) });
    }
    return out;
  }
  const last = events.length - 1;
  const a = view.from * last;
  const b = view.to * last;
  const step = Math.max(1, niceStep(b - a, count));
  for (let i = Math.ceil(a / step) * step; i <= b + 1e-9; i += step) {
    out.push({ share: i / last, label: `#${i}` });
  }
  return out;
}

/** A tick label placed on the axis: where its text is anchored, and which side of the tick. */
export type PlacedTick = { x: number; label: string; anchor: "start" | "end" };

/**
 * Places the axis's tick labels (`x` in viewBox units, left to right): a label starts just after
 * its tick, or ends just before it where it would run past `right`; a label that would print over
 * the one before it is left out, so the axis never shows two labels on top of each other.
 */
export function placeTicks(
  ticks: { x: number; label: string }[],
  right: number,
  fontSize: number,
): PlacedTick[] {
  const out: PlacedTick[] = [];
  let lastEnd = Number.NEGATIVE_INFINITY;
  for (const { x, label } of ticks) {
    const w = label.length * charWidth(fontSize);
    const end = x + 3 + w > right;
    const left = end ? x - 3 - w : x + 3;
    if (left < lastEnd + 4) continue;
    out.push({ x: end ? x - 3 : x + 3, label, anchor: end ? "end" : "start" });
    lastEnd = left + w;
  }
  return out;
}

/** A zoom window: the shares of the run's span it starts and ends at (0 ≤ from < to ≤ 1). */
type View = { from: number; to: number };
const FULL: View = { from: 0, to: 1 };

/** `view` zoomed by `factor` (< 1 zooms in) around the share `at`, kept within [0, 1]. */
export function zoomed(view: View, factor: number, at: number): View {
  const span = Math.min(1, Math.max(1 / MAX_ZOOM, (view.to - view.from) * factor));
  const anchor = view.from + at * (view.to - view.from);
  let from = anchor - at * span;
  from = Math.min(Math.max(0, from), 1 - span);
  return { from, to: from + span };
}

/** `view` moved by `share` of its own span, kept within [0, 1]. */
export function panned(view: View, share: number): View {
  const span = view.to - view.from;
  const from = Math.min(Math.max(0, view.from + share * span), 1 - span);
  return { from, to: from + span };
}

type Track =
  | { kind: "instance"; instance: string; visits: TimelineVisit[]; depth: number }
  | { kind: "group"; group: TimelineGroup };

/** Captures a pointer for the chart; a pointer the browser no longer tracks is left alone. */
function capture(el: Element | null, id: number, on: boolean) {
  try {
    if (on) el?.setPointerCapture(id);
    else if (el?.hasPointerCapture(id)) el.releasePointerCapture(id);
  } catch {
    // not an active pointer (it ended meanwhile): nothing to capture
  }
}

export function FlameChart(p: ComponentProps) {
  const { context, timeline } = usePanelModel(p, "timeline");
  const [view, setView] = useState<View>(FULL);
  const [scale, setScale] = useState<TimelineScale>("time");
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; view: View; moved: boolean } | undefined>(undefined);
  /** The pointers down on the chart (a pinch is two), by id: where each is now. */
  const pointers = useRef(new Map<number, number>());
  const pinch = useRef<{ distance: number; view: View; at: number } | undefined>(undefined);
  /** A client x as a share of the plot (0 at its left edge, 1 at its right). */
  const shareAt = (clientX: number) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box?.width) return 0.5;
    const unit = ((clientX - box.left) / box.width) * WIDTH;
    return Math.min(1, Math.max(0, (unit - LABEL) / (RIGHT - LABEL)));
  };
  // Ctrl/⌘ + wheel zooms around the pointer; a horizontal or Shift wheel pans. A plain wheel
  // scrolls the page. Registered by hand: React's wheel listener is passive, and the page must
  // not zoom or scroll when the chart takes the wheel.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const at = shareAt(e.clientX);
        setView((v) => zoomed(v, Math.exp(e.deltaY * 0.01), at));
      } else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        const delta = e.shiftKey ? e.deltaY : e.deltaX;
        setView((v) => {
          if (v.to - v.from >= 1) return v;
          e.preventDefault();
          return panned(v, delta / 500);
        });
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });
  const visits = timeline?.visits ?? [];
  const groups = timeline?.groups ?? [];
  if (!visits.length && !groups.length) {
    return (
      <PanelShell panel="timeline" context={context}>
        <PanelEmpty>
          {context.mode === "definition" ? "No run yet." : "Nothing in the window."}
        </PanelEmpty>
      </PanelShell>
    );
  }
  const byInstance = new Map<string, TimelineVisit[]>();
  for (const v of visits) byInstance.set(v.instance, [...(byInstance.get(v.instance) ?? []), v]);
  const tracks: Track[] = [
    ...[...byInstance].map(
      ([instance, list]): Track => ({
        kind: "instance",
        instance,
        visits: list,
        depth: Math.max(...list.map((v) => v.depth)) + 1,
      }),
    ),
    ...groups.map((group): Track => ({ kind: "group", group })),
  ];
  const times = [
    ...visits.flatMap((v) => [v.start, v.end ?? v.start]),
    ...groups.flatMap((g) => [g.start, g.end ?? g.start]),
  ];
  const t0 = Math.min(...times);
  const t1 = Math.max(...times, t0 + 1);
  // Every event time (a visit's start or end), for the events scale.
  const events = [...new Set(times)].sort((a, b) => a - b);
  const x = (t: number) =>
    LABEL +
    ((shareOf(t, scale, t0, t1, events) - view.from) / (view.to - view.from)) * (RIGHT - LABEL);
  const ticks = axisTicks(scale, view, t0, t1, events);
  const tickX = (share: number) =>
    LABEL + ((share - view.from) / (view.to - view.from)) * (RIGHT - LABEL);
  /** A bar's visible part (within the plot), or nothing when it is out of the window. */
  const visible = (start: number, end: number) => {
    const a = Math.max(LABEL, x(start));
    const b = Math.min(RIGHT, Math.max(x(end), x(start) + 2));
    return b <= LABEL || a >= RIGHT ? undefined : { x: a, width: Math.max(2, b - a) };
  };
  const heights = tracks.map((t) => (t.kind === "instance" ? t.depth : 1) * BAR + GAP);
  const height = AXIS + heights.reduce((a, b) => a + b, 0) + 20;
  const cursor = isStamp(context.cursor) ? stampTime(context.cursor) : undefined;
  const cursorX = cursor === undefined ? undefined : x(cursor);
  const picked = context.picked;
  const zoom = 1 / (view.to - view.from);
  const center = (view.from + view.to) / 2;
  const toCenter = (v: View, factor: number) =>
    zoomed(v, factor, (center - v.from) / (v.to - v.from));
  let y = AXIS;
  return (
    <PanelShell panel="timeline" context={context}>
      <Toolbar className="gap-1" aria-label="Timeline zoom">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Zoom in"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => setView((v) => toCenter(v, 0.5))}
        >
          <ZoomInIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Zoom out"
          disabled={zoom <= 1}
          onClick={() => setView((v) => toCenter(v, 2))}
        >
          <ZoomOutIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Reset zoom"
          disabled={zoom <= 1}
          onClick={() => setView(FULL)}
        >
          <RotateCcwIcon />
        </Button>
        <span className="text-xs text-muted-foreground tabular-nums" data-zoom={zoom}>
          {zoom > 1.01 ? `×${zoom < 10 ? zoom.toFixed(1) : Math.round(zoom)}` : "Whole run"}
          {zoom > 1.01 ? " · drag to pan" : " · Ctrl + wheel to zoom"}
        </span>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          className="ml-auto"
          aria-label="Timeline scale"
          value={scale}
          onValueChange={(v) => {
            if (v === "time" || v === "events") setScale(v);
          }}
        >
          <ToggleGroupItem value="time" aria-label="Real time">
            Time
          </ToggleGroupItem>
          <ToggleGroupItem value="events" aria-label="One step per event">
            Events
          </ToggleGroupItem>
        </ToggleGroup>
      </Toolbar>
      <ChartFrame data-chart="flame" className="p-3">
        <svg
          ref={svg}
          className={cn(
            "touch-pan-y text-foreground tabular-nums select-none",
            zoom > 1.01 && "cursor-grab",
          )}
          width="100%"
          viewBox={`0 0 ${WIDTH} ${height}`}
          role="img"
          aria-label="Flame chart"
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            pointers.current.set(e.pointerId, e.clientX);
            if (pointers.current.size === 2) {
              // Two fingers: a pinch zooms around the point between them.
              const [a, b] = [...pointers.current.values()];
              pinch.current = { distance: Math.abs(a - b) || 1, view, at: shareAt((a + b) / 2) };
              drag.current = undefined;
              for (const id of pointers.current.keys()) capture(svg.current, id, true);
              return;
            }
            if (zoom <= 1.01) return;
            drag.current = { x: e.clientX, view, moved: false };
          }}
          onPointerMove={(e) => {
            if (!pointers.current.has(e.pointerId)) return;
            pointers.current.set(e.pointerId, e.clientX);
            const pin = pinch.current;
            if (pin && pointers.current.size === 2) {
              const [a, b] = [...pointers.current.values()];
              const factor = pin.distance / (Math.abs(a - b) || 1);
              setView(zoomed(pin.view, factor, pin.at));
              return;
            }
            const d = drag.current;
            const box = svg.current?.getBoundingClientRect();
            if (!d || !box?.width) return;
            const dx = e.clientX - d.x;
            if (!d.moved && Math.abs(dx) < 4) return;
            if (!d.moved) capture(svg.current, e.pointerId, true);
            d.moved = true;
            const plot = (box.width * (RIGHT - LABEL)) / WIDTH;
            setView(panned(d.view, -dx / plot));
          }}
          onPointerUp={(e) => {
            pointers.current.delete(e.pointerId);
            if (pointers.current.size < 2) pinch.current = undefined;
            capture(svg.current, e.pointerId, false);
            if (!pointers.current.size) drag.current = undefined;
          }}
          onPointerCancel={(e) => {
            pointers.current.delete(e.pointerId);
            pinch.current = undefined;
            drag.current = undefined;
          }}
          onClickCapture={(e) => {
            // A drag that panned is not a click on the bar it ended over.
            if (drag.current?.moved) e.stopPropagation();
          }}
        >
          <g data-axis={scale} className="text-muted-foreground">
            <line x1={LABEL} x2={RIGHT} y1={AXIS - 4} y2={AXIS - 4} className="stroke-border" />
            {ticks.map((tick) => {
              const tx = tickX(tick.share);
              return (
                <line
                  key={tick.share}
                  x1={tx}
                  x2={tx}
                  y1={AXIS - 8}
                  y2={height}
                  className="stroke-border/60"
                  strokeDasharray="2 3"
                />
              );
            })}
            {placeTicks(
              ticks.map((tick) => ({ x: tickX(tick.share), label: tick.label })),
              WIDTH,
              9,
            ).map((tick) => (
              <text
                key={tick.label}
                x={tick.x}
                textAnchor={tick.anchor}
                y={AXIS - 9}
                fontSize={9}
                className="fill-current"
              >
                {tick.label}
              </text>
            ))}
          </g>
          {tracks.map((track, i) => {
            const top = y;
            y += heights[i];
            if (track.kind === "group") {
              const g = track.group;
              const name = `${g.process} ×${g.instances}`;
              const bar = visible(g.start, g.end ?? t1);
              return (
                <g key={`group-${g.key}`} data-group={g.key}>
                  <text x={4} y={top + BAR - 5} fontSize={11} className="fill-current">
                    {fitLabel(name, LABEL - 10, 11)}
                    <title>{name}</title>
                  </text>
                  {bar ? (
                    <rect
                      x={bar.x}
                      y={top}
                      width={bar.width}
                      height={BAR - 2}
                      rx={3}
                      className="fill-muted stroke-foreground/20"
                    >
                      <title>
                        {name} in {g.state}: {g.visits} visits, {g.active} active
                      </title>
                    </rect>
                  ) : null}
                </g>
              );
            }
            return (
              <g key={track.instance} data-track={track.instance}>
                <text x={4} y={top + BAR - 5} fontSize={11} className="fill-current">
                  {fitLabel(track.instance, LABEL - 10, 11)}
                  <title>{track.instance}</title>
                </text>
                {(() => {
                  // Each row (a depth of the track) lays its labels out on its own.
                  const keyOf = (v: TimelineVisit) => `${v.state}-${v.visit}-${v.depth}`;
                  const rows = new Map<number, LabelSlot[]>();
                  for (const v of track.visits) {
                    const bar = visible(v.start, v.end ?? t1);
                    if (!bar) continue;
                    const row = rows.get(v.depth) ?? [];
                    row.push({ key: keyOf(v), text: v.state, x: bar.x, width: bar.width });
                    rows.set(v.depth, row);
                  }
                  const labels = new Map<string, string>();
                  for (const row of rows.values()) {
                    for (const [k, t] of layoutLabels(row, 10)) labels.set(k, t);
                  }
                  return track.visits.map((v) => {
                    const bar = visible(v.start, v.end ?? t1);
                    if (!bar) return null;
                    const isPicked = picked?.instance === v.instance && picked.state === v.state;
                    const label = labels.get(keyOf(v));
                    return (
                      // biome-ignore lint/a11y/useSemanticElements: an SVG bar acts as a button
                      <g
                        key={`${v.state}-${v.visit}`}
                        data-visit={v.visit}
                        data-state={v.state}
                        data-instance={v.instance}
                        role="button"
                        tabIndex={0}
                        aria-label={`${v.instance} ${v.state} visit ${v.visit}`}
                        onClick={() =>
                          void act(p, A.pick, { instance: v.instance, state: v.state })
                        }
                        onDoubleClick={() => void act(p, A.seek, { stamp: v.from })}
                        onKeyDown={(e) => {
                          if (e.key === "Enter")
                            void act(p, A.pick, { instance: v.instance, state: v.state });
                        }}
                      >
                        <rect
                          x={bar.x}
                          y={top + v.depth * BAR}
                          width={bar.width}
                          height={BAR - 2}
                          rx={3}
                          data-active={v.end === undefined || undefined}
                          data-picked={isPicked || undefined}
                          className={cn(
                            // Soft tints, not solid fills: the timeline supports the page, it does
                            // not lead it. Running visits are a light primary tint with a hairline
                            // edge, finished ones muted; the picked visit gets the focus ring.
                            "cursor-pointer transition-colors",
                            v.end === undefined
                              ? "fill-primary/12 stroke-primary/35 hover:fill-primary/20"
                              : "fill-muted stroke-foreground/20 hover:fill-accent",
                            isPicked && "fill-primary/20 stroke-ring stroke-[1.5]",
                          )}
                        />
                        {label ? (
                          <text
                            x={bar.x + 3}
                            y={top + v.depth * BAR + BAR - 6}
                            fontSize={10}
                            data-label={v.state}
                            className={cn(
                              "pointer-events-none",
                              v.end === undefined ? "fill-foreground" : "fill-muted-foreground",
                            )}
                          >
                            {label}
                          </text>
                        ) : null}
                        <title>
                          {v.state} (visit {v.visit})
                          {v.duration !== undefined ? `: ${v.duration} ms` : ": active"}
                        </title>
                      </g>
                    );
                  });
                })()}
              </g>
            );
          })}
          {cursorX !== undefined &&
          cursor !== undefined &&
          cursor >= t0 &&
          cursorX >= LABEL &&
          cursorX <= RIGHT ? (
            <line
              className="text-destructive/70"
              x1={cursorX}
              x2={cursorX}
              y1={0}
              y2={height}
              stroke="currentColor"
              strokeWidth={1}
            />
          ) : null}
        </svg>
      </ChartFrame>
      {groups.length ? (
        <ul
          className="flex flex-col gap-0.5 text-xs text-muted-foreground"
          aria-label="Grouped tracks"
        >
          {groups.map((g) => (
            <li key={g.key}>
              {g.process} ×{g.instances} in {g.state}: {g.visits} visits, {g.active} active
            </li>
          ))}
        </ul>
      ) : null}
    </PanelShell>
  );
}
