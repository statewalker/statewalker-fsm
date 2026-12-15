// The Timeline as a flame chart: one track per instance, each visit of a state a bar from when it
// was entered to when it was left, nested states stacked under their parents like call frames;
// at scale the child tracks of a group are summed up in one row ("Leaf ×120"). A bar picks its
// state; a double click moves the cursor to the step that entered it. SVG, sized by its tracks.
import {
  DEBUGGER_ACTIONS,
  isStamp,
  stampTime,
  type TimelineGroup,
  type TimelineVisit,
} from "@statewalker/fsm-process.core";
import { cn } from "@statewalker/ui.view.shadcn";
import { ChartFrame } from "../ui/chart-frame.tsx";
import type { ComponentProps } from "../view-renderer/index.ts";
import { act, PanelEmpty, PanelShell, usePanelModel } from "./common.tsx";

const A = DEBUGGER_ACTIONS.timeline;
const BAR = 18;
const GAP = 6;
const LABEL = 150;
const WIDTH = 900;

type Track =
  | { kind: "instance"; instance: string; visits: TimelineVisit[]; depth: number }
  | { kind: "group"; group: TimelineGroup };

export function FlameChart(p: ComponentProps) {
  const { context, timeline } = usePanelModel(p, "timeline");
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
  const x = (t: number) => LABEL + ((t - t0) / (t1 - t0)) * (WIDTH - LABEL - 10);
  const heights = tracks.map((t) => (t.kind === "instance" ? t.depth : 1) * BAR + GAP);
  const height = heights.reduce((a, b) => a + b, 0) + 20;
  const cursor = isStamp(context.cursor) ? stampTime(context.cursor) : undefined;
  const picked = context.picked;
  let y = 0;
  return (
    <PanelShell panel="timeline" context={context}>
      <ChartFrame data-chart="flame" className="p-3">
        <svg
          className="text-foreground tabular-nums"
          width="100%"
          viewBox={`0 0 ${WIDTH} ${height}`}
          role="img"
          aria-label="Flame chart"
        >
          {tracks.map((track, i) => {
            const top = y;
            y += heights[i];
            if (track.kind === "group") {
              const g = track.group;
              const end = g.end ?? t1;
              return (
                <g key={`group-${g.key}`} data-group={g.key}>
                  <text x={4} y={top + BAR - 5} fontSize={11} className="fill-current">
                    {g.process} ×{g.instances}
                  </text>
                  <rect
                    x={x(g.start)}
                    y={top}
                    width={Math.max(2, x(end) - x(g.start))}
                    height={BAR - 2}
                    className="fill-muted stroke-border"
                  >
                    <title>
                      {g.process} ×{g.instances} in {g.state}: {g.visits} visits, {g.active} active
                    </title>
                  </rect>
                </g>
              );
            }
            return (
              <g key={track.instance} data-track={track.instance}>
                <text x={4} y={top + BAR - 5} fontSize={11} className="fill-current">
                  {track.instance}
                </text>
                {track.visits.map((v) => {
                  const end = v.end ?? t1;
                  const isPicked = picked?.instance === v.instance && picked.state === v.state;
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
                      onClick={() => void act(p, A.pick, { instance: v.instance, state: v.state })}
                      onDoubleClick={() => void act(p, A.seek, { stamp: v.from })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter")
                          void act(p, A.pick, { instance: v.instance, state: v.state });
                      }}
                    >
                      <rect
                        x={x(v.start)}
                        y={top + v.depth * BAR}
                        width={Math.max(2, x(end) - x(v.start))}
                        height={BAR - 2}
                        data-active={v.end === undefined || undefined}
                        data-picked={isPicked || undefined}
                        className={cn(
                          "cursor-pointer",
                          v.end === undefined ? "fill-primary" : "fill-secondary stroke-border",
                          isPicked && "stroke-ring stroke-2",
                        )}
                      />
                      <text
                        x={x(v.start) + 3}
                        y={top + v.depth * BAR + BAR - 6}
                        fontSize={10}
                        className={cn(
                          "pointer-events-none",
                          v.end === undefined
                            ? "fill-primary-foreground"
                            : "fill-secondary-foreground",
                        )}
                      >
                        {v.state}
                      </text>
                      <title>
                        {v.state} (visit {v.visit})
                        {v.duration !== undefined ? `: ${v.duration} ms` : ": active"}
                      </title>
                    </g>
                  );
                })}
              </g>
            );
          })}
          {cursor !== undefined && cursor >= t0 ? (
            <line
              className="text-destructive"
              x1={x(cursor)}
              x2={x(cursor)}
              y1={0}
              y2={height}
              stroke="currentColor"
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
