// PROTOTYPE process views shared by the layouts: stage stepper, a stage's steps, its parallel
// workers, the FSM chart (the explorer's chart.js, themed), the activity log, and the data a stage
// produces. Each layout picks and places them differently.
import { Check, CircleDashed, Hand, Loader2, Users } from "lucide-react";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { type Any, STAGES, store, useProcess } from "@/process/store";
import { renderChart } from "../../../process-explorer/src/explorer/chart.js";
import { renderPanels } from "../../../process-explorer/src/explorer/panels.js";
import { Pill, StatusPill } from "./common";
import { DocsetView, ExamplesView, PartView, TemplateView, TocView } from "./data";
import { ReportDocument } from "./report";

export type StepStatus = "done" | "active" | "waiting" | "todo";

/** Status of a state of the root process, from the run's path and visit counts. */
export function statusOf(key: string): StepStatus {
  const s = store;
  if (!s.root) return "todo";
  if (s.path.includes(key)) return s.stateConfig(s.path).actor === "user" ? "waiting" : "active";
  return s.root.visited.has(key) || s.status === "done" ? "done" : "todo";
}

export function StatusIcon({ status, className }: { status: StepStatus; className?: string }) {
  if (status === "done") return <Check className={cn("size-4 text-state-done", className)} />;
  if (status === "active")
    return <Loader2 className={cn("size-4 animate-spin text-primary", className)} />;
  if (status === "waiting") return <Hand className={cn("size-4 text-state-user", className)} />;
  return <CircleDashed className={cn("size-4 text-muted-foreground/60", className)} />;
}

/** The five stages as a horizontal stepper. */
export function StageStepper({
  className,
  onSelect,
  selected,
}: {
  className?: string;
  onSelect?: (key: string) => void;
  selected?: string;
}) {
  useProcess();
  return (
    <ol className={cn("flex items-center gap-1 text-sm", className)}>
      {STAGES.map((st, i) => {
        const status = statusOf(st.key);
        return (
          <Fragment key={st.key}>
            {i > 0 && (
              <li
                className={cn(
                  "h-px w-4 shrink-0 bg-border sm:w-8",
                  status !== "todo" && "bg-primary/50",
                )}
              />
            )}
            <li>
              <button
                type="button"
                onClick={() => onSelect?.(st.key)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1 whitespace-nowrap transition-colors",
                  status === "active" && "border-primary bg-primary/10 font-medium text-primary",
                  status === "waiting" &&
                    "border-state-user bg-state-user/10 font-medium text-state-user",
                  status === "done" && "text-foreground",
                  status === "todo" && "text-muted-foreground",
                  selected === st.key && "ring-2 ring-ring/50",
                )}
              >
                <StatusIcon status={status} className="size-3.5" />
                {st.label}
              </button>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}

/** The steps of one stage, with status and worker progress. */
export function StepList({
  stage,
  onSelect,
  selected,
}: {
  stage: string;
  onSelect?: (key: string) => void;
  selected?: string;
}) {
  const s = useProcess();
  const conf = s.config.states.find((x: Any) => x.key === stage);
  return (
    <ul className="space-y-1">
      {(conf?.states ?? []).map((st: Any) => {
        const status = statusOf(st.key);
        const workers = s.workersOf(st.key);
        const done = workers.filter((w: Any) => w.status === "done").length;
        return (
          <li key={st.key}>
            <button
              type="button"
              onClick={() => onSelect?.(st.key)}
              className={cn(
                "flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent",
                selected === st.key && "bg-accent",
              )}
            >
              <StatusIcon status={status} className="mt-0.5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block",
                    status === "todo" && "text-muted-foreground",
                    status !== "todo" && status !== "done" && "font-medium",
                  )}
                >
                  {st.label}{" "}
                  {st.actor === "user" && <span className="text-xs text-state-user">· you</span>}
                </span>
                {workers.length > 0 && (
                  <span className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <Users className="size-3" /> {done}/{workers.length}
                    <Progress value={(done / workers.length) * 100} className="h-1 flex-1" />
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Parallel workers a state started (examples, parts, audit shares): one row each. */
export function WorkersList({
  state,
  from = 0,
  onOpen,
}: {
  state: string;
  from?: number;
  onOpen?: (run: Any) => void;
}) {
  const s = useProcess();
  const workers = s.workersOf(state).slice(from);
  if (!workers.length) return null;
  return (
    <div className="grid gap-1.5">
      {workers.map((w: Any) => {
        const steps: Any[] = w.config.states ?? [];
        const at = steps.findIndex((x) => x.key === w.leaf?.key);
        const pct =
          w.status === "done" ? 100 : at < 0 ? 5 : Math.round(((at + 0.5) / steps.length) * 100);
        return (
          <button
            type="button"
            key={w.id}
            onClick={() => onOpen?.(w)}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 rounded-md border px-2.5 py-1.5 text-left text-xs hover:bg-accent"
          >
            <span className="truncate font-medium">
              {w.label.split(" · ").slice(1).join(" · ") || w.label}
            </span>
            <span className="text-muted-foreground">
              {w.status === "running" ? (
                w.stateLabel(w.leaf?.key)
              ) : (
                <StatusPill status={w.status} />
              )}
            </span>
            <Progress value={pct} className="col-span-2 h-1" />
          </button>
        );
      })}
    </div>
  );
}

/** The FSM chart of one composite state (default: the whole process), from the explorer. */
export function FsmChart({
  run,
  path,
  onPick,
}: {
  run?: Any;
  path?: string[];
  onPick?: (key: string) => void;
}) {
  const s = useProcess();
  const r = run ?? s.root;
  if (!r) return null;
  const html = renderChart(r, path ?? [r.config.key], { showLights: true });
  return (
    <div
      className="fsm-chart overflow-x-auto"
      onClick={(e) => {
        const key = (e.target as HTMLElement)
          .closest(".node")
          ?.querySelector(".n-name")
          ?.getAttribute("title");
        if (key && onPick) onPick(key);
      }}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG produced by the explorer's own chart renderer
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/**
 * A run as the explorer draws it: every state a collapsible panel holding its description, its chart
 * (with live nodes, chips and worker counts) and the panels of its sub-states; the active path is
 * open. The explorer's own HTML, written into the DOM directly so each chart keeps its horizontal
 * scroll across re-renders and the deepest active node is brought into view after a transition.
 */
export function StatePanels({
  run,
  inspected,
  onInspect,
  onRun,
}: {
  run: Any;
  inspected?: string[];
  onInspect: (path: string[]) => void;
  onRun: (id: string) => void;
}) {
  useProcess();
  const ref = useRef<HTMLDivElement>(null);
  const toggled = useRef(new Map<string, boolean>());
  const [, rerender] = useState(0);
  const lastWhere = useRef("");
  const html = renderPanels(run, {
    isOpen: (id: string, byDefault: boolean) => toggled.current.get(id) ?? byDefault,
    inspected: inspected ? `${run.id}:${inspected.join("/")}` : undefined,
    lit: true,
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const boxScroll = new Map(
      [...el.querySelectorAll(".chart-box")].map((b) => [
        b.closest("details")?.dataset.id,
        b.scrollLeft,
      ]),
    );
    el.innerHTML = html;
    for (const b of el.querySelectorAll(".chart-box"))
      b.scrollLeft = boxScroll.get(b.closest("details")?.dataset.id) ?? 0;
    const where = `${run.id}:${run.path.join("/")}`;
    if (where !== lastWhere.current) {
      lastWhere.current = where;
      [...el.querySelectorAll(".node.active")]
        .at(-1)
        ?.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }, [html, run]);
  return (
    <div
      ref={ref}
      className="fsm-chart fsm-panels"
      onClick={(e) => {
        const t = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
        if (!t) return;
        const { act, id, path, run: runId } = t.dataset;
        if (act === "panel" && id) {
          e.preventDefault(); // the open state is ours, not the <details> element's
          const open = t.parentElement?.hasAttribute("open");
          toggled.current.set(id, !open);
          rerender((n) => n + 1);
        } else if ((act === "inspect" || act === "state") && path) {
          e.preventDefault();
          e.stopPropagation();
          onInspect(path.split("/"));
        } else if ((act === "select-run" || act === "workers") && runId) {
          const r =
            act === "workers"
              ? run.children.find((c: Any) => c.parentState === t.dataset.state)
              : { id: runId };
          if (r) onRun(r.id);
        }
      }}
    />
  );
}

/** The root run's log, newest first. */
export function ActivityLog({ limit = 60 }: { limit?: number }) {
  const s = useProcess();
  const log: Any[] = s.root?.log ?? [];
  return (
    <ol className="space-y-1 font-mono text-[11px]">
      {[...log]
        .reverse()
        .slice(0, limit)
        .map((l, i) => (
          <li
            key={i}
            className={cn(
              "text-muted-foreground",
              l.kind === "event" && "text-foreground",
              l.kind === "error" && "text-destructive",
            )}
          >
            <span className="mr-1.5 inline-block w-14 text-muted-foreground/70">{l.kind}</span>
            {l.text}
          </li>
        ))}
    </ol>
  );
}

/** What a stage (or step) has produced so far. */
export function StageData({ state }: { state: string }) {
  const s = useProcess();
  const stage =
    STAGES.find((x) => x.key === state)?.key ??
    s.config.states.find((x: Any) => x.states?.some((c: Any) => c.key === state))?.key;
  if (state === "ExtractParts" || state === "AuditReport" || state === "AnalyseExamples")
    return <WorkersList state={state} onOpen={() => {}} />;
  switch (stage) {
    case "ExamplesAnalysis":
      return <ExamplesView />;
    case "TemplateGeneration":
      return <TemplateView />;
    case "DataAnalysis":
      return s.world?.toc.length ? <TocView /> : <DocsetView />;
    case "DataExtraction":
      return <TocView />;
    case "ReportGeneration":
      return <ReportDocument />;
    default:
      return null;
  }
}

export { PartView, Pill };
