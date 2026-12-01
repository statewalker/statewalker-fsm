// PROTOTYPE nested state chart as SVG (the look of variant D). Props only: it knows nothing of a
// session. The active path is outlined, the active leaf carries the token, the last transition taken
// is drawn in the accent colour. In focus mode a composite shows its children only while it is on
// the active path (or selected), so a small panel stays readable; the view scrolls to the token.

import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import type { Actor, ProcessNode } from "@/process/model";
import { type LEdge, type LNode, layoutChart, type Point } from "./layout";

export interface StateChartProps {
  def: ProcessNode;
  /** active state keys of this process, outermost first (no instance suffixes) */
  activePath: string[];
  /** the event the process took last and every state it left: its arrows are highlighted */
  last?: { exited: string[]; event: string };
  visits?: Map<string, number>;
  breakpoints?: Set<string>;
  selected?: string;
  /** collapse composites off the active path */
  focus?: boolean;
  /** which composites show their children; overrides `focus` */
  expand?: (n: ProcessNode) => boolean;
  /** what a spawning state's badge says, e.g. "3 × Extract section" */
  spawnLabel?: (stateKey: string) => string | undefined;
  onSelect?: (key: string) => void;
  onToggleBreakpoint?: (key: string) => void;
  onSpawnClick?: (key: string) => void;
  className?: string;
}

const ACTOR_STROKE: Record<Actor, string> = { system: "stroke-sky-500", agent: "stroke-violet-500", tool: "stroke-amber-500", user: "stroke-emerald-500" };
const ACTOR_TEXT: Record<Actor, string> = {
  system: "fill-sky-600 dark:fill-sky-300",
  agent: "fill-violet-600 dark:fill-violet-300",
  tool: "fill-amber-600 dark:fill-amber-300",
  user: "fill-emerald-600 dark:fill-emerald-300",
};

/** SVG shapes that act as buttons: clickable, focusable, Enter/Space. */
const button = (fn: (() => void) | undefined, label: string) => ({
  role: "button",
  tabIndex: 0,
  "aria-label": label,
  style: { cursor: "pointer" },
  onClick: fn,
  onKeyDown: (e: { key: string }) => (e.key === "Enter" || e.key === " ") && fn?.(),
});

const clip = (text: string, px: number, charW = 6.4) => (text.length * charW <= px ? text : `${text.slice(0, Math.max(1, Math.floor(px / charW) - 1))}…`);

function arrowHead(a: Point, b: Point) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const s = 6;
  const p1 = { x: b.x - s * Math.cos(ang - 0.45), y: b.y - s * Math.sin(ang - 0.45) };
  const p2 = { x: b.x - s * Math.cos(ang + 0.45), y: b.y - s * Math.sin(ang + 0.45) };
  return `${b.x},${b.y} ${p1.x},${p1.y} ${p2.x},${p2.y}`;
}

function Edge({ e, hot }: { e: LEdge; hot: boolean }) {
  const pts = e.points;
  const d = `M${pts.map((p) => `${p.x},${p.y}`).join(" L")}`;
  const label = e.kind === "initial" && e.events[0] === "*" ? "" : e.events.join(", ");
  const tone = hot ? "stroke-sky-500" : e.kind === "back" ? "stroke-muted-foreground/70" : "stroke-muted-foreground";
  return (
    <g>
      <path d={d} fill="none" className={cn(tone, e.kind === "shortcut" && "[stroke-dasharray:4_3]")} strokeWidth={hot ? 2.2 : 1.2} />
      <polygon points={arrowHead(pts[pts.length - 2], pts[pts.length - 1])} className={hot ? "fill-sky-500" : "fill-muted-foreground"} />
      {label &&
        (e.label.vertical ? (
          <text
            x={e.label.x}
            y={e.label.y}
            transform={`rotate(-90 ${e.label.x} ${e.label.y})`}
            textAnchor="middle"
            className={cn("font-mono text-[9px]", hot ? "fill-sky-600 dark:fill-sky-300" : "fill-muted-foreground")}
          >
            {label}
          </text>
        ) : (
          <text x={e.label.x} y={e.label.y} className={cn("font-mono text-[10px]", hot ? "fill-sky-600 dark:fill-sky-300" : "fill-muted-foreground")}>
            {label}
          </text>
        ))}
    </g>
  );
}

function NodeG({ l, p, depth }: { l: LNode; p: StateChartProps; depth: number }) {
  const { node } = l;
  const key = node.key;
  const onPath = p.activePath.includes(key);
  const isLeafActive = p.activePath.at(-1) === key && !l.children.length && !l.collapsed;
  const tokenHere = p.activePath.at(-1) === key || (l.collapsed && onPath);
  const v = p.visits?.get(key) ?? 0;
  const bp = p.breakpoints?.has(key);
  const composite = l.children.length > 0;
  const spawn = node.spawns ? p.spawnLabel?.(key) : undefined;
  const lastHot = (e: LEdge) => !!p.last && p.last.exited.includes(e.from) && e.events.includes(p.last.event);

  return (
    <g transform={`translate(${l.x},${l.y})`} data-token={tokenHere ? "" : undefined}>
      <rect
        width={l.w}
        height={l.h}
        rx={composite ? 14 : 10}
        className={cn(
          composite ? (depth % 2 ? "fill-background" : "fill-muted/40") : "fill-card",
          onPath ? "stroke-amber-500" : "stroke-border",
          isLeafActive && "fill-amber-100 dark:fill-amber-500/15",
          !v && !onPath && "[stroke-dasharray:4_3] opacity-70",
          p.selected === key && "stroke-sky-500",
        )}
        strokeWidth={onPath || p.selected === key ? 2 : 1.2}
        {...button(() => p.onSelect?.(key), `select ${node.label}`)}
      />
      {l.collapsed && <rect x={3} y={3} width={l.w - 6} height={l.h - 6} rx={8} fill="none" className="stroke-border" strokeWidth={1} pointerEvents="none" />}
      {/* title */}
      <text
        x={bp ? 22 : 10}
        y={composite ? 17 : 19}
        className={cn("pointer-events-none fill-foreground", composite ? "text-[10px] font-semibold tracking-wider uppercase" : "text-[12px] font-medium")}
      >
        {clip(composite ? node.label.toUpperCase() : node.label, l.w - 70)}
      </text>
      {node.actor && (
        <text x={l.w - 8} y={composite ? 17 : 19} textAnchor="end" className={cn("pointer-events-none text-[9px] font-medium", ACTOR_TEXT[node.actor])}>
          {node.actor}
        </text>
      )}
      {node.actor && !composite && <line x1={10} x2={l.w - 10} y1={l.h - 1} y2={l.h - 1} className={ACTOR_STROKE[node.actor]} strokeWidth={2} strokeOpacity={0.5} />}
      {!composite && (
        <text x={10} y={36} className="pointer-events-none fill-muted-foreground text-[10px]">
          {spawn ? "" : clip(l.collapsed ? `▸ ${node.children?.length} states` : (node.summary ?? ""), l.w - 40)}
        </text>
      )}
      {spawn && (
        <g {...button(() => p.onSpawnClick?.(key), `show the processes ${node.label} spawned`)}>
          <rect x={8} y={27} width={l.w - 48} height={15} rx={4} className="fill-violet-500/15 stroke-violet-500/40" />
          <text x={14} y={38} className="fill-violet-700 font-mono text-[9.5px] dark:fill-violet-300">
            ⑂ {clip(spawn, l.w - 64, 5.8)}
          </text>
        </g>
      )}
      {v > 0 && !composite && (
        <text x={l.w - 8} y={l.h - 9} textAnchor="end" className="pointer-events-none fill-muted-foreground font-mono text-[9px]">
          ×{v}
        </text>
      )}
      {/* breakpoint dot */}
      {p.onToggleBreakpoint && (
        <circle
          cx={11}
          cy={composite ? 13 : 15}
          r={5}
          className={bp ? "fill-red-500" : "fill-transparent hover:fill-red-500/30"}
          {...button(() => p.onToggleBreakpoint?.(key), `toggle breakpoint on ${node.label}`)}
        />
      )}
      {composite && l.initial && <circle cx={l.initial.x} cy={l.initial.y} r={4.5} className="fill-foreground" />}
      {composite && l.final && (
        <g>
          <circle cx={l.final.x} cy={l.final.y} r={7} className="fill-none stroke-foreground" strokeWidth={1.5} />
          <circle cx={l.final.x} cy={l.final.y} r={3.5} className="fill-foreground" />
        </g>
      )}
      {l.edges.map((e) => (
        <Edge key={`${e.from}|${e.to}`} e={e} hot={lastHot(e)} />
      ))}
      {l.children.map((c) => (
        <NodeG key={c.node.key} l={c} p={p} depth={depth + 1} />
      ))}
      {tokenHere && !composite && (
        <g transform={`translate(${l.w - 2},2)`} pointerEvents="none">
          <circle r={9} className="fill-amber-400/50">
            <animate attributeName="r" values="5;11;5" dur="1.6s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.9;0;0.9" dur="1.6s" repeatCount="indefinite" />
          </circle>
          <circle r={5} className="fill-amber-500 stroke-background" strokeWidth={2} />
        </g>
      )}
    </g>
  );
}

export function StateChart(p: StateChartProps) {
  const { def, activePath, focus = true, selected, expand } = p;
  const lay = useMemo(
    () => layoutChart(def, expand ?? ((n) => !focus || n.key === def.key || activePath.includes(n.key) || n.key === selected)),
    [def, focus, activePath, selected, expand],
  );
  const box = useRef<HTMLDivElement>(null);
  const tokenKey = activePath.join("/");
  // keep the token in view: scroll only this box, never the page
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll when the active state changes
  useEffect(() => {
    const b = box.current;
    const t = b?.querySelector("[data-token]") as SVGGElement | null;
    if (!b || !t) return;
    const br = b.getBoundingClientRect();
    const tr = t.getBoundingClientRect();
    b.scrollLeft += tr.left - br.left - (br.width - Math.min(tr.width, br.width)) / 2;
    b.scrollTop += tr.top - br.top - (br.height - Math.min(tr.height, br.height)) / 2;
  }, [tokenKey, def]);

  return (
    <div ref={box} className={cn("h-full overflow-auto", p.className)}>
      <svg width={lay.w + 24} height={lay.h + 24} className="block" role="img" aria-label={`${def.label} state chart`}>
        <g transform="translate(12,12)">
          <NodeG l={lay} p={p} depth={0} />
        </g>
      </svg>
    </div>
  );
}
