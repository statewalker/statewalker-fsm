// The standard panels: data at the cursor and watches (the Debug session), breakpoints and held
// events (Run control, read-only unless the run is live), and the query console.
import {
  type Breakpoint,
  type BreakpointKind,
  type BreakpointState,
  type ConsoleResult,
  DEBUGGER_ACTIONS,
  ROOT_INSTANCE,
  type WatchView,
} from "@statewalker/fsm-process.core";
import { useState } from "react";
import type { ComponentProps } from "../view-renderer/index.ts";
import { act, isLive, listOf, PanelShell, text, usePanelModel } from "./common.tsx";

const A = DEBUGGER_ACTIONS;

/** The picked instance (the root without a pick) at the cursor: status, path, variables. */
export function DataPanel(p: ComponentProps) {
  const { context, instance } = usePanelModel(p, "data");
  if (!instance) {
    return (
      <PanelShell panel="data" context={context}>
        <p className="fsm-empty">No instance.</p>
      </PanelShell>
    );
  }
  const variables = Object.entries(instance.variables ?? {});
  return (
    <PanelShell panel="data" context={context}>
      <dl className="fsm-data" data-instance={instance.instance}>
        <dt>Instance</dt>
        <dd>
          {instance.instance} ({instance.process})
        </dd>
        <dt>Status</dt>
        <dd>{instance.status}</dd>
        <dt>Active path</dt>
        <dd>{instance.path.join(" / ") || "(ended)"}</dd>
        {context.picked?.instance === instance.instance ? (
          <>
            <dt>Picked state</dt>
            <dd>{context.picked.state}</dd>
          </>
        ) : null}
      </dl>
      <table className="fsm-variables" aria-label="Variables">
        <tbody>
          {variables.length ? (
            variables.map(([name, value]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>
                  <code>{JSON.stringify(value)}</code>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td>No variables.</td>
            </tr>
          )}
        </tbody>
      </table>
    </PanelShell>
  );
}

/** A labelled input with an Add/Run button: the watches' and the console's. */
function ExpressionForm({
  label,
  disabled,
  onSubmit,
}: {
  label: string;
  disabled?: boolean;
  onSubmit(expression: string): void;
}) {
  const [value, setValue] = useState("");
  return (
    <form
      className="fsm-expression"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        onSubmit(value.trim());
        setValue("");
      }}
    >
      <label>
        Expression{" "}
        <input
          aria-label="Expression"
          value={value}
          disabled={disabled}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <button type="submit" disabled={disabled}>
        {label}
      </button>
    </form>
  );
}

const valueText = (v: { value?: unknown; error?: string }) =>
  v.error !== undefined ? `error: ${v.error}` : JSON.stringify(v.value);

/** The watches (CEL subset), each evaluated in each instance in focus at the cursor. */
export function WatchesPanel(p: ComponentProps) {
  const { context, watches, page } = usePanelModel(p, "watches");
  const list = listOf<WatchView>(watches);
  const paged = page && page.shown < page.total ? page : undefined;
  const expressions = list.map((w) => w.expression);
  const set = (next: string[]) => void act(p, A.watches.set, { watches: next });
  return (
    <PanelShell panel="watches" context={context}>
      {paged ? (
        <p className="fsm-note">
          Evaluated over the first {paged.shown} of {paged.total} instances in focus.
        </p>
      ) : null}
      <ul className="fsm-watches">
        {list.map((w) => (
          <li key={w.expression}>
            <code>{w.expression}</code>
            <button
              type="button"
              aria-label={`Remove ${w.expression}`}
              onClick={() => set(expressions.filter((e) => e !== w.expression))}
            >
              ×
            </button>
            <ul>
              {w.values.map((v) => (
                <li key={v.instance}>
                  {v.instance}: <code>{valueText(v)}</code>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <ExpressionForm
        label="Add"
        disabled={context.mode === "definition"}
        onSubmit={(e) => set([...expressions, e])}
      />
    </PanelShell>
  );
}

const KINDS: BreakpointKind[] = ["state", "event", "spawn", "data", "check"];
/** The field of a breakpoint each kind's target fills. */
const TARGET: Record<BreakpointKind, keyof Breakpoint> = {
  state: "state",
  event: "event",
  spawn: "child",
  data: "key",
  check: "check",
};

const describe = (b: BreakpointState) =>
  `${b.kind} ${text(b[TARGET[b.kind]] ?? "any")}${b.process ? ` in ${b.process}` : ""}${b.condition ? ` if ${b.condition}` : ""}${b.hitCondition ? ` hits ${b.hitCondition}` : ""}`;

/** Run control's breakpoints: listed with their hits; added, enabled or removed on a live run. */
export function BreakpointsPanel(p: ComponentProps) {
  const { context, breakpoints } = usePanelModel(p, "breakpoints");
  const list = listOf<BreakpointState>(breakpoints);
  const live = isLive(context);
  const [kind, setKind] = useState<BreakpointKind>("state");
  const [target, setTarget] = useState("");
  const [process, setProcess] = useState("");
  const [condition, setCondition] = useState("");
  const set = (next: Breakpoint[]) => void act(p, A.breakpoints.set, { breakpoints: next });
  const strip = ({ hits: _h, error: _e, ...b }: BreakpointState): Breakpoint => b;
  return (
    <PanelShell panel="breakpoints" context={context}>
      {list.length ? (
        <ul className="fsm-breakpoints">
          {list.map((b) => (
            <li key={b.id} data-breakpoint={b.id}>
              <label>
                <input
                  type="checkbox"
                  checked={b.enabled !== false}
                  disabled={!live}
                  onChange={(e) =>
                    set(
                      list.map((o) =>
                        o.id === b.id ? { ...strip(o), enabled: e.target.checked } : strip(o),
                      ),
                    )
                  }
                />{" "}
                {describe(b)}
              </label>{" "}
              <span className="fsm-hits">{b.hits} hits</span>
              {b.error ? <span className="fsm-error"> {b.error}</span> : null}
              <button
                type="button"
                disabled={!live}
                aria-label={`Remove ${describe(b)}`}
                onClick={() => set(list.filter((o) => o.id !== b.id).map(strip))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="fsm-empty">No breakpoints.</p>
      )}
      <form
        className="fsm-breakpoint-form"
        onSubmit={(e) => {
          e.preventDefault();
          const added: Breakpoint = {
            kind,
            ...(target ? { [TARGET[kind]]: target } : {}),
            ...(process ? { process } : {}),
            ...(condition ? { condition } : {}),
          };
          set([...list.map(strip), added]);
          setTarget("");
          setCondition("");
        }}
      >
        <select
          aria-label="Kind"
          value={kind}
          disabled={!live}
          onChange={(e) => setKind(e.target.value as BreakpointKind)}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        <input
          aria-label="Target"
          placeholder={TARGET[kind]}
          value={target}
          disabled={!live}
          onChange={(e) => setTarget(e.target.value)}
        />
        <input
          aria-label="Process"
          placeholder="process"
          value={process}
          disabled={!live}
          onChange={(e) => setProcess(e.target.value)}
        />
        <input
          aria-label="Condition"
          placeholder="condition"
          value={condition}
          disabled={!live}
          onChange={(e) => setCondition(e.target.value)}
        />
        <button type="submit" disabled={!live}>
          Add
        </button>
      </form>
    </PanelShell>
  );
}

/** The proposals a paused run holds, each releasable; forcing an event into an instance. */
export function HeldEventsPanel(p: ComponentProps) {
  const { context, held } = usePanelModel(p, "held");
  const list = listOf<NonNullable<typeof held>[number]>(held);
  const live = isLive(context);
  const [event, setEvent] = useState("");
  const [instance, setInstance] = useState("");
  return (
    <PanelShell panel="held" context={context}>
      {list.length ? (
        <ul className="fsm-held">
          {list.map((h) => (
            <li key={h.id} data-instance={h.instance}>
              <code>{h.event}</code> in {h.instance} ({h.source})
              <button
                type="button"
                disabled={!live}
                onClick={() => void act(p, A.held.release, { instance: h.instance })}
              >
                Release
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="fsm-empty">Nothing held.</p>
      )}
      <form
        className="fsm-force"
        onSubmit={(e) => {
          e.preventDefault();
          if (!event) return;
          const into = instance || context.picked?.instance;
          void act(p, A.held.force, { event, ...(into ? { instance: into } : {}) });
          setEvent("");
        }}
      >
        <input
          aria-label="Event"
          placeholder="event"
          value={event}
          disabled={!live}
          onChange={(e) => setEvent(e.target.value)}
        />
        <input
          aria-label="Instance"
          placeholder={context.picked?.instance ?? ROOT_INSTANCE}
          value={instance}
          disabled={!live}
          onChange={(e) => setInstance(e.target.value)}
        />
        <button type="submit" disabled={!live}>
          Force
        </button>
      </form>
    </PanelShell>
  );
}

/** Expressions (CEL subset) over the instances at the cursor; Datalog queries come later. */
export function QueryConsole(p: ComponentProps) {
  const { context, results } = usePanelModel(p, "console");
  const list = listOf<ConsoleResult>(results);
  return (
    <PanelShell panel="console" context={context}>
      <p className="fsm-note">
        CEL expressions over the instances at the cursor. Datalog queries over the history come
        later.
      </p>
      <ol className="fsm-console">
        {list.map((r, i) => (
          <li key={i}>
            <code>{r.expression}</code>
            {r.error !== undefined ? (
              <span className="fsm-error"> {r.error}</span>
            ) : (
              <ul>
                {(r.values ?? []).map((v) => (
                  <li key={v.instance}>
                    {v.instance}: <code>{valueText(v)}</code>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      <ExpressionForm
        label="Run"
        disabled={context.mode === "definition"}
        onSubmit={(expression) => void act(p, A.console.query, { expression })}
      />
      <button type="button" onClick={() => void act(p, A.console.clear)}>
        Clear
      </button>
    </PanelShell>
  );
}
