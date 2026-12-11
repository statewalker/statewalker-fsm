// The History list: the entries of the Debug session's window, each with the active path after
// it and the variables it changed; a step moves the cursor there; Live returns to the live edge.
import {
  DEBUGGER_ACTIONS,
  type HistoryEntry,
  type VariableChanges,
} from "@statewalker/fsm-process.core";
import type { ComponentProps } from "@statewalker/shared-views-react";
import { act, listOf, PanelShell, stampClock, text, usePanelModel } from "./common.tsx";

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
        <p className="fsm-empty">No history yet.</p>
      </PanelShell>
    );
  }
  return (
    <PanelShell panel="history" context={context}>
      <div className="fsm-history-head">
        <button
          type="button"
          disabled={context.cursor === undefined}
          onClick={() => void act(p, A.seek, { stamp: null })}
        >
          Live
        </button>
        {next ? (
          <button
            type="button"
            onClick={() => void act(p, A.window, { since: next, limit: list.length })}
          >
            Later entries
          </button>
        ) : null}
      </div>
      <ol className="fsm-history">
        {list.map((e) => {
          const diff = diffOf(e);
          const path = e.type === "step" ? e.to : undefined;
          return (
            <li
              key={e.stamp}
              data-stamp={e.stamp}
              data-type={e.type}
              aria-current={e.stamp === at ? "step" : undefined}
              className={e.stamp === at ? "fsm-entry fsm-at" : "fsm-entry"}
            >
              <span className="fsm-time">{stampClock(e.stamp)}</span>{" "}
              <span className="fsm-instance">{e.instance}</span>{" "}
              <span className="fsm-summary">{summary(e)}</span>
              {path ? (
                <span className="fsm-path" title="Active path">
                  {" → "}
                  {path.join(" / ") || "(ended)"}
                </span>
              ) : null}
              {diff.length ? <pre className="fsm-diff">{diff.join("\n")}</pre> : null}
              {e.type === "step" ? (
                <button
                  type="button"
                  aria-label={`Go to step ${text(e.step)} (${e.instance})`}
                  onClick={() => void act(p, A.seek, { stamp: e.stamp })}
                >
                  Go
                </button>
              ) : null}
            </li>
          );
        })}
      </ol>
    </PanelShell>
  );
}
