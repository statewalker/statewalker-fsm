// PROTOTYPE variant C — time travel (Redux DevTools). No source, no stack panel: the run is a list of
// events; picking one moves the whole process there. The inspector shows that event as Action,
// State, Diff, Path (the active states) and Raw. A slider at the bottom scrubs the run; breakpoints
// are flags on events and marks on the slider; "skip" (replay without an event) is a stub.

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Flag,
  Pause,
  Play,
  Rewind,
  SkipForward,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { VariantProps } from "@/app/main";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useSession } from "@/debugger/session";
import { ACTOR_FILL, ActorBadge, DataTree, fmtMs, short } from "@/debugger/ui";
import { cn } from "@/lib/utils";
import { baseKey, findNode } from "@/process/model";

type Tab = "action" | "state" | "diff" | "path" | "raw";

export function TimeTravelVariant({ session }: VariantProps) {
  const { cursor, running, skipped, stopReason } = useSession(session);
  const [filter, setFilter] = useState("");
  const [tab, setTab] = useState<Tab>("diff");
  const step = session.step;
  const trace = session.trace;
  const total = trace.at(-1)?.at ?? 1;
  const row = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: follow the cursor
  useEffect(() => {
    row.current?.scrollIntoView({ block: "nearest" });
  }, [cursor]);
  const shown = trace.filter(
    (s) =>
      !filter ||
      s.event.toLowerCase().includes(filter.toLowerCase()) ||
      s.to.join("/").toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <div className="flex h-full flex-col bg-zinc-50 text-foreground dark:bg-zinc-950">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b bg-background px-3 text-sm">
        <span className="font-semibold">Product report</span>
        <span className="text-xs text-muted-foreground">
          run 2026-11-30 14:02 · {trace.length} events · {fmtMs(total)}
        </span>
        <span
          className={cn(
            "ml-auto rounded-full px-2 py-0.5 text-xs",
            running ? "bg-sky-500/15 text-sky-700 dark:text-sky-300" : "bg-muted",
          )}
        >
          {running ? "replaying…" : stopReason}
        </span>
        <button
          type="button"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => session.sendEvent("export run (JSON)")}
        >
          <Download className="size-3.5" /> Export
        </button>
      </div>
      <div className="flex min-h-0 flex-1">
        {/* event list */}
        <div className="flex w-[38%] min-w-80 flex-col border-r bg-background">
          <div className="border-b p-2">
            <Input
              className="h-7 text-xs"
              placeholder="filter events or states…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            {shown.map((s) => {
              const future = s.index > cursor;
              const isSkipped = skipped.includes(s.index);
              const hasBp = !!session.findBreakpoint("event", s.event);
              const prev = trace[s.index - 1];
              return (
                <div
                  key={s.index}
                  ref={s.index === cursor ? row : undefined}
                  className={cn(
                    "group flex w-full items-center gap-2 border-b pr-3 text-xs hover:bg-accent",
                    s.index === cursor && "bg-sky-500/15 hover:bg-sky-500/20",
                    future && "opacity-45",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => session.jumpTo(s.index)}
                    className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-3 text-left"
                  >
                    <span className="w-6 font-mono text-[10px] text-muted-foreground">
                      {s.index}
                    </span>
                    <span className={cn("size-2 rounded-full", ACTOR_FILL[s.actor])} />
                    <span
                      className={cn(
                        "font-mono font-medium",
                        isSkipped && "line-through opacity-50",
                      )}
                    >
                      {s.event}
                    </span>
                    <span className="truncate text-muted-foreground">
                      → {s.entered.map(baseKey).at(-1) ?? "end"}
                    </span>
                    {s.changes.length > 0 && (
                      <span className="rounded bg-muted px-1 text-[10px]">Δ{s.changes.length}</span>
                    )}
                  </button>
                  <span className="ml-auto flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => session.toggleSkip(s.index)}
                      className="hidden rounded border px-1 text-[10px] group-hover:inline hover:bg-background"
                    >
                      {isSkipped ? "unskip" : "skip"}
                    </button>
                    <button
                      type="button"
                      title="break on this event"
                      onClick={() => session.toggleBreakpoint("event", s.event)}
                    >
                      <Flag
                        className={cn(
                          "size-3",
                          hasBp
                            ? "fill-red-500 text-red-500"
                            : "text-muted-foreground/30 group-hover:text-muted-foreground",
                        )}
                      />
                    </button>
                    <span className="w-12 text-right font-mono text-[10px] text-muted-foreground">
                      +{fmtMs(s.at - (prev?.at ?? 0))}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        {/* inspector */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2 border-b bg-background px-3 py-1.5">
            <span className="font-mono text-sm font-semibold">{step.event}</span>
            <ActorBadge actor={step.actor} />
            <ToggleGroup
              type="single"
              size="sm"
              variant="outline"
              className="ml-auto"
              value={tab}
              onValueChange={(v) => v && setTab(v as Tab)}
            >
              {(["action", "state", "diff", "path", "raw"] as Tab[]).map((t) => (
                <ToggleGroupItem key={t} value={t} className="h-7 px-3 text-xs capitalize">
                  {t}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-4">
            {tab === "action" && (
              <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
                <dt className="text-muted-foreground">event</dt>
                <dd className="font-mono">{step.event}</dd>
                <dt className="text-muted-foreground">fired by</dt>
                <dd>
                  <ActorBadge actor={step.actor} />
                </dd>
                <dt className="text-muted-foreground">left</dt>
                <dd className="font-mono text-xs">{step.exited.join(" ⟵ ") || "—"}</dd>
                <dt className="text-muted-foreground">entered</dt>
                <dd className="font-mono text-xs">{step.entered.join(" → ") || "(finished)"}</dd>
                <dt className="text-muted-foreground">at</dt>
                <dd>{fmtMs(step.at)}</dd>
                {step.note && (
                  <>
                    <dt className="text-muted-foreground">note</dt>
                    <dd className="text-amber-700 dark:text-amber-300">{step.note}</dd>
                  </>
                )}
              </dl>
            )}
            {tab === "state" && (
              <DataTree data={step.data} changed={new Set(step.changes.map((c) => c.key))} />
            )}
            {tab === "diff" &&
              (step.changes.length ? (
                <div className="space-y-2 font-mono text-xs">
                  {step.changes.map((c) => (
                    <div key={c.key} className="rounded border bg-background p-2">
                      <div className="mb-1 font-semibold">{c.key}</div>
                      <div className="text-red-600 line-through dark:text-red-400">
                        {JSON.stringify(c.before) ?? "undefined"}
                      </div>
                      <div className="text-emerald-700 dark:text-emerald-400">
                        {JSON.stringify(c.after)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  This event moved the process without changing its data.
                </p>
              ))}
            {tab === "path" && (
              <div className="font-mono text-sm">
                {step.to.length === 0 && <p className="text-muted-foreground">finished</p>}
                {step.to.map((k, d) => {
                  const n = findNode(session.process, k);
                  const fresh = step.entered.includes(k);
                  return (
                    <div
                      key={k}
                      style={{ paddingLeft: d * 20 }}
                      className="flex items-center gap-2 py-0.5"
                    >
                      <span className="text-muted-foreground">{d === 0 ? "" : "└"}</span>
                      <span
                        className={cn(
                          fresh && "font-semibold text-emerald-700 dark:text-emerald-400",
                        )}
                      >
                        {n?.label}
                      </span>
                      <span className="text-xs text-muted-foreground">{k}</span>
                      {fresh && (
                        <span className="rounded bg-emerald-500/15 px-1 text-[10px] text-emerald-700 dark:text-emerald-300">
                          entered
                        </span>
                      )}
                    </div>
                  );
                })}
                {step.exited.length > 0 && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    left: {step.exited.join(", ")}
                  </p>
                )}
              </div>
            )}
            {tab === "raw" && (
              <pre className="text-xs">{JSON.stringify({ ...step, data: step.data }, null, 2)}</pre>
            )}
          </div>
          <div className="border-t bg-background px-3 py-2 text-[11px] text-muted-foreground">
            {step.changes.length
              ? `changed: ${step.changes.map((c) => `${c.key} = ${short(c.after)}`).join(" · ")}`
              : "no data change"}
          </div>
        </div>
      </div>
      {/* slider */}
      <div className="flex h-14 shrink-0 items-center gap-2 border-t bg-background px-3 pb-1">
        <button
          type="button"
          className="rounded p-1 hover:bg-accent"
          onClick={session.reverseContinue}
          title="back to previous breakpoint"
        >
          <Rewind className="size-4" />
        </button>
        <button
          type="button"
          className="rounded p-1 hover:bg-accent"
          onClick={session.stepBack}
          title="previous event"
        >
          <ChevronLeft className="size-4" />
        </button>
        <button
          type="button"
          className="rounded-full bg-primary p-1.5 text-primary-foreground"
          onClick={
            running
              ? session.pause
              : cursor === trace.length - 1
                ? session.restart
                : session.continue
          }
        >
          {running ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
        <button
          type="button"
          className="rounded p-1 hover:bg-accent"
          onClick={session.stepInto}
          title="next event"
        >
          <ChevronRight className="size-4" />
        </button>
        <button
          type="button"
          className="rounded p-1 hover:bg-accent"
          onClick={session.stepOver}
          title="next event at this level"
        >
          <SkipForward className="size-4" />
        </button>
        <div className="relative mx-3 flex-1">
          <div className="pointer-events-none absolute inset-x-0 -top-2 h-2">
            {trace.map((s) => (
              <span
                key={s.index}
                className={cn(
                  "absolute h-2 w-0.5",
                  session.hitAt(s.index)
                    ? "bg-red-500"
                    : skipped.includes(s.index)
                      ? "bg-muted-foreground/30"
                      : ACTOR_FILL[s.actor],
                )}
                style={{ left: `${(s.index / (trace.length - 1)) * 100}%` }}
              />
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={trace.length - 1}
            value={cursor}
            onChange={(e) => session.jumpTo(Number(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>
        <span className="w-20 text-right font-mono text-xs">
          {cursor} / {trace.length - 1}
        </span>
      </div>
    </div>
  );
}
