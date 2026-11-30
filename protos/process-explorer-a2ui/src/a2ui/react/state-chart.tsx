// PROTOTYPE the StateChart catalog component: one composite state's transitions, laid out by
// @statewalker/fsm-charts (vendored dagre) and drawn as SVG with theme tokens. The theme's primary
// marks the active state, the events possible now (dashed) and the held event the run takes next
// (solid; click to release); a chart colour marks user stops; the last event taken is drawn in the foreground colour.

import { buildFlatCharts } from "@statewalker/fsm-charts/layout";
import * as lodash from "lodash-es";
import { GitFork, Layers, Sparkles, UserRound } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import type { ActionDef } from "../protocol";
import type { StateChartSpec } from "../ui";
import { BreakpointDot, NEW_TIP, Tip } from "./catalog";

const NODE_W = 210;
const NODE_H = 92;
const PSEUDO = 16;
/** The node's foreignObject reaches RING px beyond the node: the active ring is drawn outside it. */
const RING = 8;
const INITIAL = "<initial>";
const FINAL = "<final>";

type Act = (def: ActionDef | undefined, extra?: Record<string, unknown>) => void;
type Point = { x: number; y: number };

/** Smooth path through dagre's points (Catmull-Rom → cubic Bézier). */
function curve(points: Point[]) {
  if (points.length < 3) return `M${points.map((p) => `${p.x},${p.y}`).join(" L")}`;
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
  }
  return d;
}

const keyOf = (from: string, event: string, to: string) => `${from === INITIAL ? "" : from}|${event}|${to === FINAL ? "" : to}`;

function layout(spec: StateChartSpec) {
  let n = 0;
  return buildFlatCharts({
    lodash,
    newId: (p: string) => `${p}${++n}`,
    direction: "lr",
    padding: [18, 18],
    transitions: spec.transitions,
    getStateParams: (key: string) => (key === INITIAL || key === FINAL ? { width: PSEUDO, height: PSEUDO, key, text: key } : { width: NODE_W, height: NODE_H, key, text: key }),
    getTransitionParams: (from: string, event: string, to: string) => ({
      width: from === INITIAL ? 4 : Math.max(34, (spec.eventLabels[event] ?? event).length * 6.6 + 16),
      height: 20,
      from,
      event,
      to,
      text: event,
    }),
  });
}

export function StateChart({ spec, act }: { spec: StateChartSpec; act: Act }) {
  const layoutKey = JSON.stringify([spec.transitions, spec.eventLabels]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the layout depends only on transitions and labels
  const g = useMemo(() => layout(spec), [layoutKey]);
  const activeRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  // Keep the active state in view after a transition: centre it in this chart's own scroll box.
  useEffect(() => {
    const box = boxRef.current;
    const node = activeRef.current;
    if (!spec.active || !box || !node) return;
    const b = box.getBoundingClientRect();
    const n = node.getBoundingClientRect();
    box.scrollLeft += n.left - b.left - (b.width - n.width) / 2;
  }, [spec.active]);

  const edges = spec.edges ?? {};
  const visited = new Set(spec.visited ?? []);
  const states = new Map(spec.states.map((s) => [s.key, s]));

  return (
    <div ref={boxRef} className="overflow-x-auto py-1">
      <svg viewBox={`0 0 ${g.width} ${g.height}`} width={g.width} height={g.height} className="block" role="img" aria-label={`chart of ${spec.path}`}>
        <defs>
          <marker id="sc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" />
          </marker>
        </defs>
        {g.edges.map((e) => {
          const s = edges[keyOf(e.from, e.event, e.to)] ?? {};
          return (
            <path
              key={e.id}
              d={curve(e.points)}
              markerEnd="url(#sc-arrow)"
              fill="none"
              className={cn(
                "stroke-border stroke-[1.4]",
                s.taken && "stroke-muted-foreground",
                s.candidate && "stroke-primary [stroke-dasharray:5_4]",
                s.pending && "stroke-primary stroke-[2.4] [stroke-dasharray:none]",
                s.last && "stroke-foreground stroke-[2.2] [stroke-dasharray:none]",
              )}
            />
          );
        })}
        {g.edges
          .filter((e) => e.from !== INITIAL)
          .map((e) => {
            const s = edges[keyOf(e.from, e.event, e.to)] ?? {};
            const label = spec.eventLabels[e.event] ?? e.event;
            const top = e.y - e.height;
            return (
              // biome-ignore lint/a11y/useSemanticElements: an SVG group cannot be a <button>
              <g
                key={`l${e.id}`}
                role="button"
                tabIndex={0}
                className="cursor-pointer"
                onClick={() => act(spec.actions?.edge, { event: e.event, proposal: s.pending })}
                onKeyDown={(ev) => ev.key === "Enter" && act(spec.actions?.edge, { event: e.event, proposal: s.pending })}
              >
                <title>{`${label} (${e.event})${s.condition ? `: ${s.condition}` : ""}${s.pending ? " — held: click to release" : ""}`}</title>
                <rect
                  x={e.x}
                  y={top}
                  width={e.width}
                  height={e.height}
                  rx={9}
                  className={cn(
                    "fill-card stroke-border",
                    s.candidate && "stroke-primary [stroke-dasharray:3_2]",
                    s.pending && "fill-primary stroke-primary",
                    s.last && "stroke-foreground",
                  )}
                />
                <text
                  x={e.x + e.width / 2}
                  y={top + 14}
                  textAnchor="middle"
                  className={cn(
                    "fill-muted-foreground font-mono text-[11px]",
                    (s.taken || s.last) && "fill-foreground",
                    s.candidate && "fill-primary",
                    s.pending && "fill-primary-foreground font-semibold",
                  )}
                >
                  {label}
                  {(s.taken ?? 0) > 1 ? ` ×${s.taken}` : ""}
                </text>
              </g>
            );
          })}
        {g.nodes.map((n) => {
          const top = n.y - n.height;
          if (n.key === INITIAL || n.key === FINAL) {
            const cx = n.x + PSEUDO / 2;
            const cy = top + PSEUDO / 2;
            return n.key === INITIAL ? (
              <circle key={n.id} cx={cx} cy={cy} r={6} className="fill-muted-foreground" />
            ) : (
              <g key={n.id}>
                <circle cx={cx} cy={cy} r={7} className="fill-none stroke-muted-foreground stroke-[1.5]" />
                <circle cx={cx} cy={cy} r={4} className="fill-muted-foreground" />
              </g>
            );
          }
          const st = states.get(n.key) ?? { key: n.key, label: n.key };
          const active = spec.active === n.key;
          const bp = spec.breakpoints?.[n.key];
          return (
            <foreignObject key={n.id} x={n.x - RING} y={top - RING} width={n.width + 2 * RING} height={n.height + 2 * RING}>
              {/* biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: the node is a card; its name is reachable from the tree */}
              <div
                ref={active ? activeRef : undefined}
                onClick={() => act(spec.actions?.state, { key: n.key })}
                className={cn(
                  "m-2 flex h-[calc(100%-16px)] cursor-pointer flex-col gap-0.5 overflow-hidden rounded-lg border-[1.5px] bg-card px-2 py-1.5 text-[11.5px] text-card-foreground transition-shadow hover:shadow-sm",
                  visited.has(n.key) && "bg-accent",
                  st.actor === "user" && "border-l-4 border-l-state-user",
                  st.group && "border-dashed",
                  active && "border-2 border-primary shadow-[0_0_0_3px] shadow-primary/25",
                  spec.inspected === n.key && "outline-2 outline-offset-2 outline-dashed outline-foreground",
                )}
              >
                <div className="flex items-center gap-1">
                  {bp && <BreakpointDot on={bp.on} hit={bp.hit} onToggle={() => act(spec.actions?.breakpoint, { key: n.key })} />}
                  <span className={cn("flex-1 truncate text-[12.5px] font-semibold", active && "text-primary")} title={n.key}>
                    {st.label}
                  </span>
                  {st.actor === "user" && (
                    <Tip text="Waits for the user: a form, a review or a confirmation">
                      <UserRound className="size-3.5 shrink-0 text-state-user" />
                    </Tip>
                  )}
                  {st.workers && (
                    <Tip text={`Spawns sub-processes: one ${st.workers.process} worker per item, in parallel`}>
                      <GitFork className="size-3.5 shrink-0 text-muted-foreground" />
                    </Tip>
                  )}
                  {st.isNew && (
                    <Tip text={NEW_TIP}>
                      <Sparkles className="size-3.5 shrink-0 text-primary" />
                    </Tip>
                  )}
                  {st.group ? (
                    <Tip text={`Groups ${st.group} sub-states and has no handler of its own: entering it enters one of them`}>
                      <Layers className="size-3.5 shrink-0 text-muted-foreground" />
                    </Tip>
                  ) : (
                    st.composite && <span className="font-mono text-[10px] text-muted-foreground">▸</span>
                  )}
                </div>
                <div className="line-clamp-2 text-muted-foreground">{st.summary}</div>
                <div className="mt-auto flex flex-wrap gap-1">
                  {st.chips?.map((c) => (
                    <span key={c} className="rounded bg-primary/10 px-1 font-mono text-[10.5px] text-primary">
                      {c}
                    </span>
                  ))}
                  {st.workers && (
                    <Tip text={`Sub-process ${st.workers.process}: open its first worker`}>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          act(spec.actions?.workers, { key: n.key });
                        }}
                        className="inline-flex items-center gap-0.5 rounded bg-foreground px-1 font-mono text-[10.5px] text-background"
                      >
                        <GitFork className="size-3" />
                        {st.workers.total}
                        {st.workers.running ? ` (${st.workers.running} running)` : ""}
                      </button>
                    </Tip>
                  )}
                </div>
              </div>
            </foreignObject>
          );
        })}
      </svg>
    </div>
  );
}
