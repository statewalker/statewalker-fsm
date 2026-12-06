// PROTOTYPE nested state chart as SVG (the look of variant D), laid out left to right. Props only:
// it knows nothing of a session. The active path is outlined, the active leaf carries the token,
// the last transition taken is drawn in the accent colour. In focus mode a composite shows its
// children only while it is on the active path (or selected), so a small panel stays readable; the
// view scrolls to the token. One arrow per source and target: several events on it read "N events".
// Hovering an arrow's label opens an overlay with each of its events (why it fires, how often it was
// taken); clicking the label pins the overlay until it is clicked again or the user clicks elsewhere.

import { Popover } from "radix-ui";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Actor, EventInfo, ProcessNode } from "@/process/model";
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
  /** times each transition was taken, by `${from}|${event}` */
  taken?: Map<string, number>;
  /** what a spawning state's badge says, e.g. "3 × Extract section" */
  spawnLabel?: (stateKey: string) => string | undefined;
  onSelect?: (key: string) => void;
  onToggleBreakpoint?: (key: string) => void;
  onSpawnClick?: (key: string) => void;
  className?: string;
}

const ACTOR_STROKE: Record<Actor, string> = {
  system: "stroke-sky-500",
  agent: "stroke-violet-500",
  tool: "stroke-amber-500",
  user: "stroke-emerald-500",
};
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

const clip = (text: string, px: number, charW = 6.4) =>
  text.length * charW <= px ? text : `${text.slice(0, Math.max(1, Math.floor(px / charW) - 1))}…`;

function arrowHead(a: Point, b: Point) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const s = 6;
  const p1 = { x: b.x - s * Math.cos(ang - 0.45), y: b.y - s * Math.sin(ang - 0.45) };
  const p2 = { x: b.x - s * Math.cos(ang + 0.45), y: b.y - s * Math.sin(ang + 0.45) };
  return `${b.x},${b.y} ${p1.x},${p1.y} ${p2.x},${p2.y}`;
}

/** Why `event` fires leaving `node`: its own record, else one of its leaves' (a composite's exit). */
function eventInfo(node: ProcessNode | undefined, event: string): EventInfo | undefined {
  if (!node) return undefined;
  if (node.events?.[event]) return node.events[event];
  for (const c of node.children ?? []) {
    const info = eventInfo(c, event);
    if (info) return info;
  }
  return undefined;
}

/** Which arrow's overlay is open, and whether a click pinned it. */
interface Overlay {
  open?: { key: string; pinned: boolean };
  hover(key: string, on: boolean): void;
  click(key: string): void;
  close(): void;
}
const OverlayCtx = createContext<Overlay>({ hover: () => {}, click: () => {}, close: () => {} });

function useOverlay(): Overlay {
  const [open, setOpen] = useState<Overlay["open"]>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  return {
    open,
    hover: (key, on) => {
      clearTimeout(timer.current);
      if (on)
        setOpen((o) =>
          o?.pinned && o.key !== key ? o : o?.key === key ? o : { key, pinned: false },
        );
      else
        timer.current = setTimeout(
          () => setOpen((o) => (o?.key === key && !o.pinned ? undefined : o)),
          200,
        );
    },
    click: (key) =>
      setOpen((o) => (o?.key === key && o.pinned ? undefined : { key, pinned: true })),
    close: () => setOpen(undefined),
  };
}

/** The pinned arrow's composite and ends: those states are highlighted. */
function pinnedEnds(ov: Overlay): { owner: string; from: string; to: string } | undefined {
  if (!ov.open?.pinned) return undefined;
  const k = ov.open.key;
  const at = k.indexOf(":");
  const [from, to] = k.slice(at + 1).split("|");
  return { owner: k.slice(0, at), from, to };
}

/**
 * One arrow, in two parts: the line goes under the states (with a wide invisible hit area: hovering
 * opens the overlay, clicking pins it and highlights both ends), the label over them, so no state
 * hides it; the label anchors the overlay.
 */
function Edge({
  e,
  hot,
  owner,
  p,
  part,
}: {
  e: LEdge;
  hot: boolean;
  owner: LNode;
  p: StateChartProps;
  part: "line" | "label";
}) {
  const ov = useContext(OverlayCtx);
  const pts = e.points;
  const key = `${owner.node.key}:${e.from}|${e.to}`;
  const open = ov.open?.key === key;
  const pinned = open && ov.open?.pinned;
  const name = e.events.length > 1 ? `${e.events.length} events` : e.events[0];
  const handlers = {
    "data-arrow": key,
    onMouseEnter: () => ov.hover(key, true),
    onMouseLeave: () => ov.hover(key, false),
    ...button(
      () => ov.click(key),
      `${name} from ${e.from || "start"} to ${e.to || "end"}: details`,
    ),
  };
  if (part === "line") {
    const d = `M${pts.map((pt) => `${pt.x},${pt.y}`).join(" L")}`;
    const tone =
      hot || open
        ? "stroke-sky-500"
        : e.kind === "back"
          ? "stroke-muted-foreground/70"
          : "stroke-muted-foreground";
    return (
      <g>
        <path
          d={d}
          fill="none"
          className={cn(
            tone,
            e.kind === "shortcut" && "[stroke-dasharray:4_3]",
            pinned && "[stroke-dasharray:0.1_4] [stroke-linecap:round]",
          )}
          strokeWidth={pinned ? 2.6 : hot || open ? 2.2 : 1.2}
        />
        <polygon
          points={arrowHead(pts[pts.length - 2], pts[pts.length - 1])}
          className={hot || open ? "fill-sky-500" : "fill-muted-foreground"}
        />
        <path
          d={d}
          fill="none"
          stroke="transparent"
          strokeWidth={10}
          pointerEvents="stroke"
          {...handlers}
        />
      </g>
    );
  }
  const many = e.events.length > 1;
  const taken = e.events.reduce((n, ev) => n + (p.taken?.get(`${e.from}|${ev}`) ?? 0), 0);
  const { label } = e;
  return (
    <Popover.Root open={open} onOpenChange={(o) => !o && ov.close()}>
      <Popover.Anchor asChild>
        <g {...handlers}>
          {label.text ? (
            <>
              <rect
                x={label.x - label.w / 2}
                y={label.y - 9}
                width={label.w}
                height={13}
                rx={6.5}
                className={cn(
                  "fill-background",
                  many ? "stroke-sky-500/60" : "stroke-border/70",
                  open && "stroke-sky-500",
                  pinned && "[stroke-dasharray:1_2]",
                )}
              />
              <text
                x={label.x}
                y={label.y + 1}
                textAnchor="middle"
                className={cn(
                  "font-mono text-[10px]",
                  hot || open
                    ? "fill-sky-600 dark:fill-sky-300"
                    : taken
                      ? "fill-foreground"
                      : "fill-muted-foreground",
                  many && "font-semibold",
                )}
              >
                {label.text}
              </text>
            </>
          ) : (
            // a default entry has no label: the overlay still needs a place to open from
            <rect x={label.x - 1} y={label.y - 1} width={2} height={2} fill="transparent" />
          )}
        </g>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          sideOffset={6}
          collisionPadding={8}
          onOpenAutoFocus={(ev) => ev.preventDefault()}
          onInteractOutside={(ev) =>
            (ev.target as Element | null)?.closest?.(`[data-arrow="${CSS.escape(key)}"]`) &&
            ev.preventDefault()
          }
          onMouseEnter={() => ov.hover(key, true)}
          onMouseLeave={() => ov.hover(key, false)}
          className="z-50 max-h-[min(360px,var(--radix-popover-content-available-height))] max-w-sm overflow-y-auto rounded-md border bg-popover p-2 text-popover-foreground text-xs shadow-md"
        >
          <EdgeDetails e={e} owner={owner} p={p} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** The overlay of one arrow: its ends, then each event with why it fires and how often it was taken. */
function EdgeDetails({ e, owner, p }: { e: LEdge; owner: LNode; p: StateChartProps }) {
  const kids = owner.node.children ?? [];
  const name = (key: string, end: string) =>
    key ? (kids.find((c) => c.key === key)?.label ?? key) : end;
  const source = kids.find((c) => c.key === e.from);
  const KIND: Record<string, string> = {
    initial: "entry",
    next: "next state",
    shortcut: "shortcut",
    back: "back link",
    exit: "exit",
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="font-semibold">
        {name(e.from, "start")} → {name(e.to, "end")}
        <span className="ml-1.5 font-normal text-muted-foreground">
          {e.from === e.to ? "loop" : KIND[e.kind]} ·{" "}
          {e.events.length === 1 ? "1 event" : `${e.events.length} events`}
        </span>
      </div>
      {e.events.map((ev) => {
        const info = eventInfo(source, ev);
        const n = p.taken?.get(`${e.from}|${ev}`) ?? 0;
        const last = !!p.last && p.last.event === ev && p.last.exited.includes(e.from);
        return (
          <div
            key={ev}
            className={cn("rounded px-1.5 py-1", last ? "bg-sky-500/10" : "bg-muted/50")}
          >
            <div className="flex items-baseline gap-2">
              <span className="font-mono font-medium">{ev === "*" ? "* (default entry)" : ev}</span>
              {info?.label && <span className="text-muted-foreground">{info.label}</span>}
              <span className="ml-auto shrink-0 text-muted-foreground">
                {last ? "taken last" : n ? `taken ×${n}` : p.taken ? "not taken yet" : ""}
              </span>
            </div>
            {info ? (
              <div className="mt-0.5 text-muted-foreground">
                {[info.source, info.trigger].filter(Boolean).join(" · ")}
                {info.condition && (
                  <>
                    {info.source || info.trigger ? ": " : ""}when {info.condition}
                  </>
                )}
              </div>
            ) : (
              <div className="mt-0.5 text-muted-foreground">
                {e.from === ""
                  ? `the first state when ${owner.node.label} is entered`
                  : "no condition recorded"}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function NodeG({
  l,
  p,
  depth,
  ownerKey,
}: {
  l: LNode;
  p: StateChartProps;
  depth: number;
  ownerKey?: string;
}) {
  const ends = pinnedEnds(useContext(OverlayCtx));
  const { node } = l;
  const key = node.key;
  const onPath = p.activePath.includes(key);
  const isLeafActive = p.activePath.at(-1) === key && !l.children.length && !l.collapsed;
  const tokenHere = p.activePath.at(-1) === key || (l.collapsed && onPath);
  const v = p.visits?.get(key) ?? 0;
  const bp = p.breakpoints?.has(key);
  const composite = l.children.length > 0;
  const spawn = node.spawns ? p.spawnLabel?.(key) : undefined;
  /** the pinned arrow, when it is drawn in this composite (its initial dot and final ring may be its ends) */
  const mine = ends?.owner === key ? ends : undefined;
  const isEnd = !!ends && ends.owner === ownerKey && (ends.from === key || ends.to === key);
  const lastHot = (e: LEdge) =>
    !!p.last && p.last.exited.includes(e.from) && e.events.includes(p.last.event);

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
      {l.collapsed && (
        <rect
          x={3}
          y={3}
          width={l.w - 6}
          height={l.h - 6}
          rx={8}
          fill="none"
          className="stroke-border"
          strokeWidth={1}
          pointerEvents="none"
        />
      )}
      {/* title */}
      <text
        x={bp ? 22 : 10}
        y={composite ? 17 : 19}
        className={cn(
          "pointer-events-none fill-foreground",
          composite
            ? "text-[10px] font-semibold tracking-wider uppercase"
            : "text-[12px] font-medium",
        )}
      >
        {clip(composite ? node.label.toUpperCase() : node.label, l.w - 70)}
      </text>
      {node.actor && (
        <text
          x={l.w - 8}
          y={composite ? 17 : 19}
          textAnchor="end"
          className={cn("pointer-events-none text-[9px] font-medium", ACTOR_TEXT[node.actor])}
        >
          {node.actor}
        </text>
      )}
      {node.actor && !composite && (
        <line
          x1={10}
          x2={l.w - 10}
          y1={l.h - 1}
          y2={l.h - 1}
          className={ACTOR_STROKE[node.actor]}
          strokeWidth={2}
          strokeOpacity={0.5}
        />
      )}
      {!composite && (
        <text x={10} y={36} className="pointer-events-none fill-muted-foreground text-[10px]">
          {spawn
            ? ""
            : clip(
                l.collapsed ? `▸ ${node.children?.length} states` : (node.summary ?? ""),
                l.w - 40,
              )}
        </text>
      )}
      {spawn && (
        <g {...button(() => p.onSpawnClick?.(key), `show the processes ${node.label} spawned`)}>
          <rect
            x={8}
            y={27}
            width={l.w - 48}
            height={15}
            rx={4}
            className="fill-violet-500/15 stroke-violet-500/40"
          />
          <text
            x={14}
            y={38}
            className="fill-violet-700 font-mono text-[9.5px] dark:fill-violet-300"
          >
            ⑂ {clip(spawn, l.w - 64, 5.8)}
          </text>
        </g>
      )}
      {v > 0 && !composite && (
        <text
          x={l.w - 8}
          y={l.h - 9}
          textAnchor="end"
          className="pointer-events-none fill-muted-foreground font-mono text-[9px]"
        >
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
      {composite && l.initial && (
        <circle
          cx={l.initial.x}
          cy={l.initial.y}
          r={4.5}
          className={mine?.from === "" ? "fill-sky-500" : "fill-foreground"}
        />
      )}
      {composite && l.final && (
        <g>
          <circle
            cx={l.final.x}
            cy={l.final.y}
            r={7}
            className={cn("fill-none", mine?.to === "" ? "stroke-sky-500" : "stroke-foreground")}
            strokeWidth={1.5}
          />
          <circle
            cx={l.final.x}
            cy={l.final.y}
            r={3.5}
            className={mine?.to === "" ? "fill-sky-500" : "fill-foreground"}
          />
        </g>
      )}
      {l.edges.map((e) => (
        <Edge key={`${e.from}|${e.to}`} e={e} hot={lastHot(e)} owner={l} p={p} part="line" />
      ))}
      {l.children.map((c) => (
        <NodeG key={c.node.key} l={c} p={p} depth={depth + 1} ownerKey={key} />
      ))}
      {l.edges.map((e) => (
        <Edge key={`${e.from}|${e.to}`} e={e} hot={lastHot(e)} owner={l} p={p} part="label" />
      ))}
      {/* an end of the pinned arrow */}
      {isEnd && (
        <rect
          x={-4}
          y={-4}
          width={l.w + 8}
          height={l.h + 8}
          rx={composite ? 17 : 13}
          fill="none"
          className="stroke-sky-500 [stroke-dasharray:2_3]"
          strokeWidth={2}
          pointerEvents="none"
        />
      )}
      {tokenHere && !composite && (
        <g transform={`translate(${l.w - 2},2)`} pointerEvents="none">
          <circle r={9} className="fill-amber-400/50">
            <animate attributeName="r" values="5;11;5" dur="1.6s" repeatCount="indefinite" />
            <animate
              attributeName="opacity"
              values="0.9;0;0.9"
              dur="1.6s"
              repeatCount="indefinite"
            />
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
    () =>
      layoutChart(
        def,
        expand ??
          ((n) => !focus || n.key === def.key || activePath.includes(n.key) || n.key === selected),
      ),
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

  const overlay = useOverlay();
  return (
    <OverlayCtx.Provider value={overlay}>
      <div ref={box} className={cn("h-full overflow-auto", p.className)}>
        <svg
          width={lay.w + 24}
          height={lay.h + 24}
          className="block"
          role="img"
          aria-label={`${def.label} state chart`}
        >
          <g transform="translate(12,12)">
            <NodeG l={lay} p={p} depth={0} />
          </g>
        </svg>
      </div>
    </OverlayCtx.Provider>
  );
}
