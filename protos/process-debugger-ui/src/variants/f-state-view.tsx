// PROTOTYPE the State view of variant F: the stack drawn as a tree, beside the picked state.
//   left   every process alive so far as one outline: a process, its states, nested states, and
//          under a spawning state the child processes it spawned. Active states are bold and their
//          branches open by themselves, so the stack is the bold chain from the root down.
//   right  the picked state: what it is, its status and visits, its breakpoint, the events it can
//          fire, the processes it spawned, what changed in it; below, the chart of its sub-states
//          (a leaf: its parent's chart, with the leaf marked). Clicking a state on the chart picks it.
// Following execution, the picked state is the active one of the process that moved last.

import { ChevronDown, ChevronRight, GitFork } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { StateChart } from "@/chart/state-chart";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ActorBadge, fmtMs, short } from "@/debugger/ui";
import { cn } from "@/lib/utils";
import { chainOf, type Instance } from "@/multi/model";
import { type MultiSession, useMulti } from "@/multi/session";
import { eventsOf, findNode, type ProcessNode, parentOf } from "@/process/model";

interface Pick {
  instance: string;
  /** undefined = the process itself */
  key?: string;
}

/** What the State view shows: the picked state, else the picked process, else the active state. */
function picked(session: MultiSession): Pick {
  const { pinned, selectedState } = session.state;
  const focus = session.focus();
  if (selectedState) return { instance: focus, key: selectedState };
  if (pinned) return { instance: pinned };
  return { instance: focus, key: (session.snapshot().paths[focus] ?? []).at(-1) };
}

/** The keys from the process root down to `key` (excluded root, included key). */
function pathTo(node: ProcessNode, key: string): string[] | undefined {
  for (const c of node.children ?? []) {
    if (c.key === key) return [c.key];
    const sub = pathTo(c, key);
    if (sub) return [c.key, ...sub];
  }
  return undefined;
}

type Status = "running" | "done" | "waiting";

function useInstanceStatus(session: MultiSession) {
  const { cursor } = useMulti(session);
  const snap = session.snapshot();
  return (i: Instance): Status => ((snap.paths[i.id] ?? []).length > 0 ? "running" : cursor >= 0 && cursor >= i.endedAt && i.endedAt > i.spawnedAt ? "done" : "waiting");
}

const STATUS_DOT: Record<Status, string> = { running: "bg-amber-500 animate-pulse", done: "bg-emerald-500", waiting: "bg-muted-foreground/50" };

// ── the tree ──────────────────────────────────────────────────────────────────────────────────

function StateTree({ session }: { session: MultiSession }) {
  const { run, cursor, breakpoints } = useMulti(session);
  const snap = session.snapshot();
  const pick = picked(session);
  const status = useInstanceStatus(session);
  const [toggled, setToggled] = useState<Map<string, boolean>>(new Map());
  const box = useRef<HTMLDivElement>(null);
  const alive = Object.values(run.instances).filter((i) => session.alive(i));

  // open by themselves: the active branches of every process, and the way to the picked state
  const auto = new Set<string>();
  {
    const openChain = (inst: Instance, keys: string[]) => {
      auto.add(`p:${inst.id}`);
      for (const k of keys) auto.add(`${inst.id}|${k}`);
    };
    for (const i of alive) {
      const path = snap.paths[i.id] ?? [];
      if (path.length || i.id === run.root) openChain(i, path);
    }
    for (const i of chainOf(run, pick.instance)) {
      const def = run.defs[i.def];
      const keys = i.id === pick.instance ? (pick.key ? (pathTo(def, pick.key) ?? []).slice(0, -1) : []) : [];
      openChain(i, keys);
      if (i.parent && i.spawnedIn) openChain(run.instances[i.parent], pathTo(run.defs[run.instances[i.parent].def], i.spawnedIn) ?? []);
    }
  }
  const isOpen = (id: string) => toggled.get(id) ?? auto.has(id);
  const toggle = (id: string) => setToggled((m) => new Map(m).set(id, !isOpen(id)));

  const selectedId = pick.key ? `${pick.instance}|${pick.key}` : `p:${pick.instance}`;
  useEffect(() => {
    const b = box.current;
    const el = b?.querySelector(`[data-id="${CSS.escape(selectedId)}"]`) as HTMLElement | null;
    if (!b || !el) return;
    const br = b.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    if (er.top < br.top || er.bottom > br.bottom) b.scrollTop += er.top - br.top - br.height / 3;
  }, [selectedId]);

  const chevron = (id: string, show: boolean) =>
    show ? (
      <button type="button" aria-label="toggle" className="text-muted-foreground hover:text-foreground" onClick={() => toggle(id)}>
        {isOpen(id) ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
      </button>
    ) : (
      <span className="w-3.5 shrink-0" />
    );

  const visitsOf = (inst: string, key: string) => {
    let n = 0;
    for (let i = 0; i <= cursor; i++) if (run.steps[i].instance === inst && run.steps[i].entered.includes(key)) n++;
    return n;
  };

  const processRow = (inst: Instance, depth: number) => {
    const def = run.defs[inst.def];
    const id = `p:${inst.id}`;
    const st = status(inst);
    const leaf = (snap.paths[inst.id] ?? []).at(-1);
    return (
      <li key={id}>
        <div
          data-id={id}
          className={cn("flex min-w-0 items-center gap-1.5 rounded-md py-0.5 pr-1 text-[13px] hover:bg-accent", selectedId === id && "bg-accent font-medium")}
          style={{ paddingLeft: depth * 12 + 2 }}
        >
          {chevron(id, (def.children ?? []).length > 0)}
          <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[st])} title={st} />
          <button type="button" className="min-w-0 truncate text-left" onClick={() => session.select(inst.id)}>
            {def.label}
            {inst.item && <span className="ml-1 font-mono text-[11px] text-muted-foreground">{inst.item}</span>}
          </button>
          <span className="ml-auto truncate pl-2 font-mono text-[11px] text-muted-foreground">{leaf ? findNode(def, leaf)?.label : st}</span>
        </div>
        {isOpen(id) && <ul>{(def.children ?? []).map((c) => stateRow(inst, c, depth + 1))}</ul>}
      </li>
    );
  };

  const stateRow = (inst: Instance, node: ProcessNode, depth: number) => {
    const id = `${inst.id}|${node.key}`;
    const path = snap.paths[inst.id] ?? [];
    const active = path.includes(node.key);
    const leafActive = path.at(-1) === node.key;
    const visits = visitsOf(inst.id, node.key);
    const kids = alive.filter((c) => c.parent === inst.id && c.spawnedIn === node.key);
    const expandable = (node.children ?? []).length > 0 || kids.length > 0;
    const bp = breakpoints.find((b) => b.kind === "state" && b.def === inst.def && b.target === node.key);
    return (
      <li key={id}>
        <div
          data-id={id}
          className={cn("group flex min-w-0 items-center gap-1.5 rounded-md py-0.5 pr-1 text-[13px] hover:bg-accent", selectedId === id && "bg-accent")}
          style={{ paddingLeft: depth * 12 + 2 }}
        >
          {chevron(id, expandable)}
          <button
            type="button"
            aria-label="toggle breakpoint"
            onClick={() => session.toggleBreakpoint("state", inst.def, node.key)}
            className={cn("size-2.5 shrink-0 rounded-full", bp ? (bp.enabled ? "bg-red-500" : "border border-red-500") : "opacity-0 group-hover:opacity-100 bg-red-500/30")}
          />
          <button
            type="button"
            className={cn(
              "min-w-0 truncate text-left",
              active ? "font-semibold text-amber-700 dark:text-amber-300" : visits ? "text-foreground" : "text-muted-foreground",
              !active && node.actor === "user" && "text-emerald-700 dark:text-emerald-400",
            )}
            onClick={() => session.select(inst.id, node.key)}
          >
            {leafActive && "▶ "}
            {node.label}
          </button>
          {node.spawns && (
            <span
              className="flex items-center gap-0.5 rounded border px-1 text-[10px] text-violet-700 dark:text-violet-300"
              title={`spawns ${run.defs[node.spawns]?.label}: done / spawned`}
            >
              <GitFork className="size-3" />
              {kids.length ? `${kids.filter((k) => status(k) === "done").length}/${kids.length}` : ""}
            </span>
          )}
          <span className="ml-auto truncate pl-2 font-mono text-[11px] text-muted-foreground">{active ? "active" : visits ? `×${visits}` : ""}</span>
        </div>
        {expandable && isOpen(id) && (
          <ul>
            {(node.children ?? []).map((c) => stateRow(inst, c, depth + 1))}
            {kids.map((k) => processRow(k, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div ref={box} className="h-full overflow-auto p-1">
      <ul className="min-w-0">{processRow(run.instances[run.root], 0)}</ul>
    </div>
  );
}

// ── the picked state ──────────────────────────────────────────────────────────────────────────

function StateInfo({ session, pick }: { session: MultiSession; pick: Pick }) {
  const { run, cursor } = useMulti(session);
  const status = useInstanceStatus(session);
  const inst = run.instances[pick.instance];
  const def = run.defs[inst.def];
  const snap = session.snapshot();
  const path = snap.paths[inst.id] ?? [];
  const mine = run.steps.slice(0, cursor + 1).filter((s) => s.instance === inst.id);

  if (!pick.key) {
    const st = status(inst);
    const parent = inst.parent ? run.instances[inst.parent] : undefined;
    return (
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">{def.label}</span>
          {inst.item && <span className="rounded bg-muted px-1 font-mono">{inst.item}</span>}
          <span className="text-muted-foreground">process · {st}</span>
        </div>
        <p className="text-muted-foreground">{def.summary}</p>
        {parent && inst.spawnedIn && (
          <p>
            spawned by{" "}
            <button type="button" className="text-sky-600 hover:underline" onClick={() => session.select(parent.id, inst.spawnedIn)}>
              {run.defs[parent.def].label} › {findNode(run.defs[parent.def], inst.spawnedIn)?.label}
            </button>{" "}
            at <span className="font-mono">#{inst.spawnedAt}</span>
          </p>
        )}
        <p className="text-muted-foreground">
          {mine.length} events so far
          {st === "done" && ` · finished at #${inst.endedAt} after ${fmtMs(run.steps[inst.endedAt].at - run.steps[inst.spawnedAt].at)}`}
        </p>
      </div>
    );
  }

  const key = pick.key;
  const node = findNode(def, key);
  if (!node) return null;
  const active = path.includes(key);
  const entries = run.steps.filter((s) => s.instance === inst.id && s.entered.includes(key));
  const enteredAt = active ? entries.filter((s) => s.index <= cursor).at(-1) : undefined;
  const bp = session.findBreakpoint("state", inst.def, key);
  const events = eventsOf(def, key);
  const fired = (e: string) => mine.filter((s) => s.event === e && s.exited.includes(key)).length;
  const kids = Object.values(run.instances).filter((c) => c.parent === inst.id && c.spawnedIn === key && session.alive(c));
  const changes = mine.filter((s) => s.from.includes(key) && s.changes.length).slice(-5);
  const now = cursor >= 0 ? run.steps[cursor].at : 0;

  return (
    <div className="space-y-2 text-xs">
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold">{node.label}</span>
        <ActorBadge actor={node.actor} />
        <span className="font-mono text-muted-foreground">{key}</span>
        <span className="ml-auto text-muted-foreground">
          in {def.label}
          {inst.item && <span className="ml-1 font-mono">{inst.item}</span>}
        </span>
      </div>
      <p className="text-muted-foreground">{node.summary}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className={cn("rounded px-1.5 py-0.5", active ? "bg-amber-500/15 text-amber-800 dark:text-amber-200" : "bg-muted")}>
          {active && enteredAt ? `active since #${enteredAt.index} · ${fmtMs(now - enteredAt.at)}` : entries.some((s) => s.index <= cursor) ? "visited" : "not visited yet"}
        </span>
        <span className="flex items-center gap-1">
          visits:
          {entries.map((s) => (
            <button
              type="button"
              key={s.index}
              onClick={() => session.jumpTo(s.index)}
              className={cn("rounded border px-1 font-mono hover:bg-accent", s.index > cursor && "opacity-40", s.index === enteredAt?.index && "border-amber-500")}
            >
              #{s.index}
            </button>
          ))}
          {!entries.length && <span className="text-muted-foreground">none in this run</span>}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" className={cn("rounded border px-1.5", bp && "border-red-500 text-red-600")} onClick={() => session.toggleBreakpoint("state", inst.def, key)}>
          {bp ? "● break on entry" : "○ break on entry"}
        </button>
        {bp && (
          <input
            className="h-6 w-48 rounded border bg-transparent px-1 font-mono outline-none placeholder:text-muted-foreground/60"
            placeholder="condition, e.g. passages < 10"
            value={bp.condition}
            onChange={(e) => session.updateBreakpoint(bp.id, { condition: e.target.value })}
          />
        )}
      </div>
      {events.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-muted-foreground">events:</span>
          {events.map((e) => (
            <span key={e.event} className="rounded bg-muted px-1.5 font-mono">
              {e.event} → {e.to}
              {fired(e.event) > 0 && <span className="ml-1 text-muted-foreground">×{fired(e.event)}</span>}
            </span>
          ))}
        </div>
      )}
      {node.spawns && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="flex items-center gap-1 text-violet-700 dark:text-violet-300">
            <GitFork className="size-3" /> spawns {run.defs[node.spawns]?.label}:
          </span>
          {kids.map((k) => (
            <button type="button" key={k.id} onClick={() => session.select(k.id)} className="flex items-center gap-1 rounded border px-1.5 hover:bg-accent">
              <span className={cn("size-1.5 rounded-full", STATUS_DOT[status(k)])} />
              {k.item}
            </button>
          ))}
          {!kids.length && <span className="text-muted-foreground">none yet</span>}
        </div>
      )}
      {changes.length > 0 && (
        <div className="font-mono text-[11px] text-muted-foreground">
          {changes.flatMap((s) =>
            s.changes.map((c) => (
              <div key={`${s.index}${c.key}`}>
                #{s.index} {c.key} = {short(c.after)}
              </div>
            )),
          )}
        </div>
      )}
    </div>
  );
}

function SubStateChart({ session, pick }: { session: MultiSession; pick: Pick }) {
  const { run, cursor, breakpoints } = useMulti(session);
  const inst = run.instances[pick.instance];
  const def = run.defs[inst.def];
  const node = pick.key ? findNode(def, pick.key) : def;
  const container = node?.children?.length ? node : ((pick.key ? parentOf(def, pick.key) : undefined) ?? def);
  const snap = session.snapshot();
  const step = cursor >= 0 ? run.steps[cursor] : undefined;
  const visits = useMemo(() => {
    const m = new Map<string, number>();
    for (let i = 0; i <= cursor; i++) if (run.steps[i].instance === inst.id) for (const k of run.steps[i].entered) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  }, [run, cursor, inst.id]);
  const expand = useMemo(() => (n: ProcessNode) => n.key === container.key, [container.key]);
  const kids = Object.values(run.instances).filter((c) => c.parent === inst.id && session.alive(c));
  const bps = new Set(breakpoints.filter((b) => b.kind === "state" && b.def === inst.def && b.enabled).map((b) => b.target));

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-6 shrink-0 items-center border-b px-2 text-[11px] text-muted-foreground">
        {container === node ? `Sub-states of ${container.label}` : `${node?.label} has no sub-states · in ${container.label}`}
      </div>
      <div className="min-h-0 flex-1">
        <StateChart
          def={container}
          activePath={snap.paths[inst.id] ?? []}
          last={step && step.instance === inst.id ? { exited: step.exited, event: step.event } : undefined}
          visits={visits}
          breakpoints={bps}
          selected={pick.key}
          expand={expand}
          spawnLabel={(key) => {
            const childDef = run.defs[findNode(def, key)?.spawns ?? ""];
            const n = kids.filter((k) => k.spawnedIn === key).length;
            return n ? `${n} × ${childDef?.label}` : `spawns ${childDef?.label}`;
          }}
          onSelect={(k) => session.select(inst.id, k)}
          onToggleBreakpoint={(k) => session.toggleBreakpoint("state", inst.def, k)}
          onSpawnClick={(k) => {
            const live = kids.filter((c) => c.spawnedIn === k);
            const next = live.find((c) => (snap.paths[c.id] ?? []).length > 0) ?? live[0];
            if (next) session.select(next.id);
          }}
        />
      </div>
    </div>
  );
}

export function StateView({ session }: { session: MultiSession }) {
  const { pinned } = useMulti(session);
  const pick = picked(session);
  return (
    <ResizablePanelGroup orientation="horizontal">
      <ResizablePanel defaultSize="36%" minSize="20%">
        <div className="flex h-full flex-col">
          <div className="flex h-6 shrink-0 items-center gap-2 border-b px-2 text-[11px] text-muted-foreground">
            processes and states
            {pinned && (
              <button type="button" className="ml-auto text-sky-600 hover:underline" onClick={() => session.pin(undefined)}>
                follow execution
              </button>
            )}
          </div>
          <div className="min-h-0 flex-1">
            <StateTree session={session} />
          </div>
        </div>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel minSize="30%">
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel defaultSize="38%" minSize="15%">
            <div className="h-full overflow-auto p-2">
              <StateInfo session={session} pick={pick} />
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel minSize="25%">
            <SubStateChart session={session} pick={pick} />
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
