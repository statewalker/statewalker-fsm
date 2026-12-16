// The History list: the entries of the Debug session's window, each with the active path after
// it and the variables it changed; a step moves the cursor there; Live returns to the live edge.

import {
  DEBUGGER_ACTIONS,
  type HistoryEntry,
  type VariableChanges,
} from "@statewalker/fsm.process";
import { Button, cn } from "@statewalker/ui.view.shadcn";
import type { ComponentProps } from "@statewalker/webrun-views-react";
import { ChevronsDownIcon, CornerDownRightIcon, RadioIcon } from "lucide-react";
import { act, listOf, PanelEmpty, PanelShell, stampClock, text, usePanelModel } from "./common.tsx";

const A = DEBUGGER_ACTIONS.history;

/** What an entry did, in a few words. */
function summary(e: HistoryEntry): string {
  switch (e.type) {
    case "step":
      return e.event ? `${e.event} (${e.source})` : "start";
    case "start":
      return `started ${e.process}`;
    case "end":
      return `${e.status} on ${e.event}`;
    case "write":
      return `${e.content === null ? "removed" : "wrote"} ${e.path}`;
    default:
      return e.type;
  }
}

/** The variables an entry changed (`set` and `unset`), as `name = value` lines. */
function diffOf(e: HistoryEntry): string[] {
  // A start entry's variables are the starting values, not changes: it shows none.
  const changes: VariableChanges | undefined =
    e.type !== "start" && "variables" in e ? e.variables : undefined;
  if (!changes) return [];
  return [
    ...Object.entries(changes.set ?? {}).map(([k, v]) => `+ ${k} = ${JSON.stringify(v)}`),
    ...(changes.unset ?? []).map((k) => `- ${k}`),
  ];
}

export function HistoryList(p: ComponentProps) {
  const { context, entries, next } = usePanelModel(p, "history");
  const list = listOf<HistoryEntry>(entries);
  const at = context.cursor ?? context.stamp;
  if (!list.length) {
    return (
      <PanelShell panel="history" context={context}>
        <PanelEmpty>No history yet.</PanelEmpty>
      </PanelShell>
    );
  }
  return (
    <PanelShell panel="history" context={context}>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="xs"
          variant="outline"
          disabled={context.cursor === undefined}
          onClick={() => void act(p, A.seek, { stamp: null })}
        >
          <RadioIcon data-icon="inline-start" />
          Live
        </Button>
        {next ? (
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => void act(p, A.window, { since: next, limit: list.length })}
          >
            <ChevronsDownIcon data-icon="inline-start" />
            Later entries
          </Button>
        ) : null}
      </div>
      <ol className="flex flex-col">
        {list.map((e) => {
          const diff = diffOf(e);
          const path = e.type === "step" ? e.to : undefined;
          return (
            <li
              key={e.stamp}
              data-stamp={e.stamp}
              data-type={e.type}
              aria-current={e.stamp === at ? "step" : undefined}
              className={cn(
                "flex flex-wrap items-baseline gap-x-2 rounded-md px-2 py-1",
                e.stamp === at && "bg-accent text-accent-foreground",
              )}
            >
              <time className="font-mono text-xs text-muted-foreground tabular-nums">
                {stampClock(e.stamp)}
              </time>
              <span className="font-mono">{e.instance}</span>
              <span>{summary(e)}</span>
              {path ? (
                <span className="text-muted-foreground" title="Active path">
                  {"→ "}
                  {path.join(" / ") || "(ended)"}
                </span>
              ) : null}
              {e.type === "step" ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  className="ml-auto"
                  aria-label={`Go to step ${text(e.step)} (${e.instance})`}
                  onClick={() => void act(p, A.seek, { stamp: e.stamp })}
                >
                  <CornerDownRightIcon data-icon="inline-start" />
                  Go
                </Button>
              ) : null}
              {diff.length ? (
                <pre className="w-full pl-4 font-mono text-xs text-muted-foreground">
                  {diff.join("\n")}
                </pre>
              ) : null}
            </li>
          );
        })}
      </ol>
    </PanelShell>
  );
}
