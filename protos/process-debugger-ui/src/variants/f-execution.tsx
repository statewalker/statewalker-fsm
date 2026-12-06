// PROTOTYPE variant F's execution controls: which run is shown (recordings, executions, saved logs,
// process descriptions), executing a description with its package's engine, re-executing a log,
// and, in the debug panel, the events the paused engine holds and the ones a debugger may force.

import { AppWindow, CirclePlay, RefreshCw, Square } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { DEFINITIONS, packageOf } from "@/live/catalog";
import { Execution } from "@/live/execution";
import { compareLogs, type LogLine, type RunLine, runFromLog } from "@/live/log";
import { closeProcessUi, followProcessUi, openProcessUi } from "@/live/process-ui-window";
import { listLogs, loadLog, logName, saveLog } from "@/live/store";
import { RUNS } from "@/multi/product-report-runs";
import { type MultiSession, useMulti } from "@/multi/session";

// ── what the page knows about executions and logs ─────────────────────────────────────────────

const executions = new Map<string, Execution>();
/** the lines of every log or execution, by run id: what a re-run executes */
const logLines = new Map<string, LogLine[]>();
const notes = new Map<string, string>();
let savedLogs: string[] = [];
let version = 0;
const listeners = new Set<() => void>();
const touch = () => {
  version++;
  for (const fn of listeners) fn();
};
const useExecutions = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => version,
  );

async function refreshLogs() {
  savedLogs = await listLogs();
  touch();
}

const descriptionOf = (lines: LogLine[]) => {
  const head = lines.find((l): l is RunLine => l.type === "run");
  return head ? `def:${head.package}:${head.levelId}` : "";
};

function execute(
  session: MultiSession,
  descriptionId: string,
  options: { autopilot: boolean; pace: number; replay?: { name: string; lines: LogLine[] } },
) {
  const p = packageOf(descriptionId);
  const defs = DEFINITIONS.find((r) => r.id === descriptionId)?.defs;
  if (!p || !defs) return;
  const name = logName(p.pkgKey, p.pkg.levels[p.level].id, options.replay ? "-rerun" : "");
  const exec = new Execution({ name, ...p, defs, ...options });
  const id = exec.run.id;
  executions.set(id, exec);
  logLines.set(id, exec.lines);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const save = async () => {
    timer = undefined;
    const ok = await saveLog(name, exec.lines);
    notes.set(
      id,
      ok ? `log: runs/${name}` : "log not saved: no dev server (pnpm dev keeps logs in runs/)",
    );
    if (exec.ended && options.replay) {
      const diff = compareLogs(options.replay.lines, exec.lines);
      notes.set(
        id,
        `${diff ? `✗ differs from ${options.replay.name}: ${diff}` : `✓ reproduces ${options.replay.name}`} · ${notes.get(id)}`,
      );
    }
    if (exec.ended) refreshLogs();
    touch();
  };
  exec.onUpdate(() => {
    if (exec.ended) {
      clearTimeout(timer);
      save();
    } else timer ??= setTimeout(save, 800);
  });
  session.addLive(exec);
  touch();
}

async function openLog(session: MultiSession, name: string) {
  const lines = await loadLog(name);
  const defs = DEFINITIONS.find((r) => r.id === descriptionOf(lines))?.defs;
  if (!defs) return;
  const id = `log:${name}`;
  logLines.set(id, lines);
  notes.set(id, `log: runs/${name}`);
  session.addRun(runFromLog(id, name, defs, lines));
}

// ── the header: run select and execution bar ──────────────────────────────────────────────────

export function RunSelect({ session }: { session: MultiSession }) {
  const { run, runs } = useMulti(session);
  useExecutions();
  useEffect(() => {
    refreshLogs();
  }, []);
  const execs = runs.filter((r) => r.id.startsWith("exec:"));
  const logs = savedLogs.filter((n) => !executions.has(`exec:${n}`));
  return (
    <select
      className="h-7 max-w-80 rounded border bg-background px-1"
      value={run.id}
      onChange={(e) => {
        const v = e.target.value;
        if (v.startsWith("log:") && !runs.some((r) => r.id === v)) openLog(session, v.slice(4));
        else session.setRun(v);
      }}
    >
      <optgroup label="Recorded runs (scripted)">
        {RUNS.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </optgroup>
      {execs.length > 0 && (
        <optgroup label="Executions (this page)">
          {execs.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </optgroup>
      )}
      {logs.length > 0 && (
        <optgroup label="Saved logs (runs/)">
          {logs.map((n) => (
            <option key={n} value={`log:${n}`}>
              {n}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="Process descriptions (execute them)">
        {DEFINITIONS.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

export function ExecutionBar({ session }: { session: MultiSession }) {
  const { run } = useMulti(session);
  useExecutions();
  const [autopilot, setAutopilot] = useState(true);
  const [pace, setPace] = useState(150);
  const exec = executions.get(run.id);
  const lines = logLines.get(run.id);
  const focus = session.focus();
  // the process UI window, when open, shows this execution's widgets for the focused instance
  useEffect(() => followProcessUi(exec, focus), [exec, focus]);
  const btn = "flex h-7 items-center gap-1 rounded border px-2 hover:bg-accent";

  if (run.id.startsWith("def:"))
    return (
      <div className="flex items-center gap-2">
        <label
          className="flex items-center gap-1 text-muted-foreground"
          title="A scripted user answers every user stop"
        >
          <input
            type="checkbox"
            checked={autopilot}
            onChange={(e) => setAutopilot(e.target.checked)}
          />{" "}
          autopilot
        </label>
        <select
          className="h-7 rounded border bg-background px-1"
          value={pace}
          onChange={(e) => setPace(Number(e.target.value))}
          title="ms per unit of fake work"
        >
          {[0, 50, 150, 400].map((p) => (
            <option key={p} value={p}>
              {p ? `${p} ms/unit` : "no delay"}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={cn(btn, "border-emerald-600 text-emerald-700 dark:text-emerald-400")}
          onClick={() => execute(session, run.id, { autopilot, pace })}
        >
          <CirclePlay className="size-3.5" /> Execute
        </button>
      </div>
    );

  if (!lines) return null;
  const live = exec && !exec.ended;
  const autopilotOn = Boolean(exec?.engine.layer("autopilot")?.enabled);
  const uiOn = Boolean(exec?.engine.layer("ui")?.enabled);
  return (
    <div className="flex min-w-0 items-center gap-2">
      {exec && (
        <button
          type="button"
          aria-pressed={uiOn}
          className={cn(
            btn,
            uiOn && "border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
          )}
          title={
            uiOn
              ? "UI layer on: the process's widgets for the focused process are in the Process UI window. Click to switch the layer off and close the window."
              : "Activate the UI layer: the process mounts its widgets, shown in a separate window, where a decision acts on the run (and is logged)"
          }
          onClick={() => {
            exec.setUi(!uiOn);
            if (uiOn) closeProcessUi();
            else openProcessUi();
          }}
        >
          <AppWindow className="size-3.5" /> UI layer {uiOn ? "on" : "off"}
        </button>
      )}
      {live ? (
        <>
          <span className="flex items-center gap-1 font-medium text-red-600">
            <span className="size-2 animate-pulse rounded-full bg-red-500" /> live
          </span>
          {!exec.options.replay && (
            <label className="flex items-center gap-1 text-muted-foreground">
              <input
                type="checkbox"
                checked={autopilotOn}
                onChange={(e) => exec.setAutopilot(e.target.checked)}
              />{" "}
              autopilot
            </label>
          )}
          <button type="button" className={btn} onClick={exec.stop}>
            <Square className="size-3" /> Stop
          </button>
        </>
      ) : (
        <button
          type="button"
          className={btn}
          title="Execute again: the logged decisions and forced events replace the autopilot"
          onClick={() =>
            execute(session, descriptionOf(lines), {
              autopilot: false,
              pace: exec?.options.pace ?? 0,
              replay: { name: run.id.replace(/^(exec|log):/, ""), lines },
            })
          }
        >
          <RefreshCw className="size-3" /> Re-run
        </button>
      )}
      <span className="truncate text-muted-foreground" title={notes.get(run.id)}>
        {notes.get(run.id)}
      </span>
    </div>
  );
}

// ── the debug panel: held events, events to force ─────────────────────────────────────────────

export function LivePane({ session }: { session: MultiSession }) {
  const { run } = useMulti(session);
  const exec = executions.get(run.id);
  if (!exec || exec.ended) return null;
  const focus = session.focus();
  const held = exec.held();
  const can = exec.candidates(focus);
  const inst = run.instances[focus];
  return (
    <div className="space-y-1 border-b px-2 py-1 text-xs">
      <div>
        <span className="font-semibold">Held</span>{" "}
        <span className="text-muted-foreground">
          {exec.paused ? "(the engine waits: step or continue)" : "(running)"}
        </span>
      </div>
      {held.length === 0 && (
        <div className="text-muted-foreground">
          nothing proposed yet: actions at work, or a user stop waiting
        </div>
      )}
      {held.map((h) => (
        <div key={`${h.instance}|${h.event}`} className="font-mono text-[11px]">
          {h.instance}: <span className="text-amber-700 dark:text-amber-300">{h.event}</span>{" "}
          <span className="text-muted-foreground">by {h.by}</span>
        </div>
      ))}
      {can.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span
            className="text-muted-foreground"
            title="Forced events are logged and replayed on a re-run"
          >
            force in {inst ? run.defs[inst.def].label : focus}
            {inst?.item ? ` ${inst.item}` : ""}:
          </span>
          {can.map((ev) => (
            <button
              key={ev}
              type="button"
              className="rounded border px-1 font-mono text-[11px] hover:bg-accent"
              onClick={() => exec.force(focus, ev)}
            >
              {ev}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
