// PROTOTYPE panel bodies of the classic debuggers (watch, breakpoints, call stack, console). The
// variants that follow the standard layout (A, B) arrange them their own way; C–E mostly don't use them.

import { Circle, CornerDownLeft, Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { findNode } from "@/process/model";
import { type DebugSession, useSession } from "./session";
import { short } from "./ui";

export function WatchList({ session }: { session: DebugSession }) {
  const { watches } = useSession(session);
  const [draft, setDraft] = useState("");
  return (
    <div className="font-mono text-xs">
      {watches.map((w, i) => {
        const r = session.watchValue(w);
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: the same expression may be watched twice
          <div
            key={`${w}-${i}`}
            className="group flex items-center gap-1 px-2 leading-5 hover:bg-accent"
          >
            <span className="text-purple-700 dark:text-purple-300">{w}</span>
            <span className="text-muted-foreground">:</span>
            <span
              className={cn("min-w-0 flex-1 truncate", r.error && "text-destructive")}
              title={r.error ?? JSON.stringify(r.value)}
            >
              {r.error ? `<${r.error}>` : short(r.value)}
            </span>
            <button
              type="button"
              className="opacity-0 group-hover:opacity-100"
              onClick={() => session.removeWatch(i)}
            >
              <X className="size-3" />
            </button>
          </div>
        );
      })}
      <form
        className="flex items-center gap-1 px-2"
        onSubmit={(e) => {
          e.preventDefault();
          session.addWatch(draft);
          setDraft("");
        }}
      >
        <Plus className="size-3 text-muted-foreground" />
        <input
          className="h-5 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
          placeholder="add expression"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </form>
    </div>
  );
}

export function BreakpointList({
  session,
  empty = "No breakpoints. Click a gutter or a state to add one.",
}: {
  session: DebugSession;
  empty?: string;
}) {
  const { breakpoints } = useSession(session);
  if (!breakpoints.length)
    return <p className="px-2 py-1 text-xs text-muted-foreground">{empty}</p>;
  return (
    <div className="text-xs">
      {breakpoints.map((bp) => (
        <div key={bp.id} className="group flex items-center gap-1.5 px-2 py-0.5 hover:bg-accent">
          <Checkbox
            checked={bp.enabled}
            onCheckedChange={(v) => session.updateBreakpoint(bp.id, { enabled: v === true })}
            className="size-3.5"
          />
          <Circle
            className={cn("size-2.5 fill-red-500 text-red-500", !bp.enabled && "opacity-40")}
          />
          <span className="font-mono">
            {bp.kind === "state"
              ? (findNode(session.process, bp.target)?.label ?? bp.target)
              : `on ${bp.target}`}
          </span>
          <span className="text-muted-foreground">{bp.kind}</span>
          <input
            className="ml-auto h-5 w-28 rounded-sm border bg-transparent px-1 font-mono text-[11px] outline-none placeholder:text-muted-foreground/60"
            placeholder="condition"
            value={bp.condition}
            onChange={(e) => session.updateBreakpoint(bp.id, { condition: e.target.value })}
          />
          <button
            type="button"
            className="opacity-0 group-hover:opacity-100"
            onClick={() => session.removeBreakpoint(bp.id)}
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

/** The active states, innermost first: the process counterpart of a call stack. */
export function CallStack({
  session,
  selected,
  onSelect,
}: {
  session: DebugSession;
  selected?: string;
  onSelect?: (key: string) => void;
}) {
  useSession(session);
  const frames = session.stack();
  if (!frames.length)
    return <p className="px-2 py-1 text-xs text-muted-foreground">Process finished.</p>;
  return (
    <div className="text-xs">
      {frames.map((f, i) => (
        <button
          type="button"
          key={f.key}
          onClick={() => onSelect?.(f.key)}
          className={cn(
            "flex w-full items-center gap-1.5 px-2 py-0.5 text-left hover:bg-accent",
            (selected ?? frames[0].key) === f.key && "bg-accent",
          )}
        >
          <span className="w-3 text-amber-500">{i === 0 ? "▶" : ""}</span>
          <span className="font-medium">{f.label}</span>
          {f.item && <span className="rounded bg-muted px-1 font-mono text-[10px]">{f.item}</span>}
          <span className="ml-auto font-mono text-[10px] text-muted-foreground">
            L{f.depth} · step {f.enteredAt}
          </span>
        </button>
      ))}
    </div>
  );
}

export function ConsoleView({ session, className }: { session: DebugSession; className?: string }) {
  const { console: lines } = useSession(session);
  const [draft, setDraft] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [h, setH] = useState(-1);
  const end = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll when a line is added
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [lines.length]);
  return (
    <div className={cn("flex h-full flex-col font-mono text-xs", className)}>
      <div className="min-h-0 flex-1 overflow-auto px-2 py-1">
        {lines.map((l, i) => (
          <pre
            // biome-ignore lint/suspicious/noArrayIndexKey: append-only log
            key={i}
            className={cn(
              "border-b border-border/40 py-0.5 whitespace-pre-wrap",
              l.kind === "input" && "text-sky-700 dark:text-sky-300",
              l.kind === "error" && "bg-destructive/10 text-destructive",
              l.kind === "info" && "text-muted-foreground italic",
              l.kind === "stub" && "text-amber-700 dark:text-amber-300",
            )}
          >
            {l.kind === "input" ? `› ${l.text}` : l.text}
          </pre>
        ))}
        <div ref={end} />
      </div>
      <form
        className="flex items-center gap-1 border-t px-2 py-1"
        onSubmit={(e) => {
          e.preventDefault();
          session.eval(draft);
          if (draft.trim()) setHistory([draft, ...history]);
          setDraft("");
          setH(-1);
        }}
      >
        <CornerDownLeft className="size-3 text-sky-500" />
        <input
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
          placeholder="evaluate in the current step, e.g. sections.Performance"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" && history[h + 1] !== undefined) {
              setH(h + 1);
              setDraft(history[h + 1]);
            } else if (e.key === "ArrowDown" && h > 0) {
              setH(h - 1);
              setDraft(history[h - 1]);
            }
          }}
        />
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground"
          onClick={session.clearConsole}
          title="clear"
        >
          <Trash2 className="size-3" />
        </button>
      </form>
    </div>
  );
}
