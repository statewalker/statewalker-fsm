// The toolbar: Run control at the live edge (continue, pause, the steps), the cursor behind it
// (the same commands move it, and Back), Restart from here, Cancel and Terminate; Start for a
// definition, with an input per parameter of its schema.
import { DEBUGGER_ACTIONS } from "@statewalker/fsm-process.core";
import { useContext, useEffect, useState } from "react";
import type { ComponentProps } from "../view-renderer/index.ts";
import {
  act,
  DebuggerHostContext,
  PanelShell,
  stampClock,
  text,
  usePanelModel,
} from "./common.tsx";
import {
  type ParameterSchema,
  parameterInputs,
  parametersOf,
  type Typed,
} from "./start-parameters.ts";

const A = DEBUGGER_ACTIONS.toolbar;

export function RunToolbar(p: ComponentProps) {
  const { context, control, started, parameters } = usePanelModel(p, "toolbar");
  const host = useContext(DebuggerHostContext);
  useEffect(() => {
    if (typeof started === "string" && started) host?.open({ run: started });
  }, [started, host]);

  if (context.mode === "definition") {
    return (
      <PanelShell panel="toolbar" context={context}>
        <StartDefinition
          process={text(context.process)}
          schema={parameters as ParameterSchema | null | undefined}
          start={(paused, values) =>
            void act(p, A.start, {
              ...(paused ? { paused: true } : {}),
              ...(Object.keys(values).length ? { parameters: values } : {}),
            })
          }
        />
      </PanelShell>
    );
  }

  const live = context.live === true;
  const behind = context.cursor !== undefined;
  const atEdge = live && !behind;
  const status = control?.status;
  const stopped = control?.stopped;
  const mode = !live
    ? `finished: read-only${behind ? `, at ${stampClock(context.cursor)}` : ""}`
    : behind
      ? `behind the live edge, at ${stampClock(context.cursor)}`
      : `live, ${text(status)}`;
  return (
    <PanelShell panel="toolbar" context={context}>
      <div className="fsm-toolbar" role="toolbar" aria-label="Commands">
        <button type="button" disabled={!behind && !live} onClick={() => void act(p, A.continue)}>
          Continue
        </button>
        <button
          type="button"
          disabled={!atEdge || status !== "running"}
          onClick={() => void act(p, A.pause)}
        >
          Pause
        </button>
        <button type="button" onClick={() => void act(p, A.step, { kind: "into" })}>
          Step into
        </button>
        <button type="button" onClick={() => void act(p, A.step, { kind: "over" })}>
          Step over
        </button>
        <button type="button" onClick={() => void act(p, A.step, { kind: "out" })}>
          Step out
        </button>
        <button type="button" onClick={() => void act(p, A.back, { kind: "into" })}>
          Back
        </button>
        <button type="button" onClick={() => void act(p, A.restart, {})}>
          Restart from here
        </button>
        <button type="button" disabled={!live} onClick={() => void act(p, A.cancel)}>
          Cancel
        </button>
        <button type="button" disabled={!live} onClick={() => void act(p, A.terminate)}>
          Terminate
        </button>
        <span className="fsm-mode" data-testid="debugger-mode">
          {mode}
        </span>
        {stopped && atEdge ? (
          <span className="fsm-stopped">
            stopped: {stopped.reason}
            {stopped.instance ? ` in ${stopped.instance}` : ""}
            {stopped.event ? ` (${stopped.event})` : ""}
          </span>
        ) : null}
      </div>
    </PanelShell>
  );
}

/**
 * Start for a definition: an input per parameter of its schema (start-parameters.ts), Start and
 * Start paused once every required one is given.
 */
function StartDefinition({
  process,
  schema,
  start,
}: {
  process: string;
  schema: ParameterSchema | null | undefined;
  start(paused: boolean, values: Record<string, unknown>): void;
}) {
  const [typed, setTyped] = useState<Typed>({});
  const { values, ready } = parametersOf(schema, typed);
  return (
    <div className="fsm-toolbar" role="toolbar" aria-label="Commands">
      <span className="fsm-mode">{process}: a definition, no run yet</span>
      {parameterInputs(schema).map((input) => {
        const set = (value: string | boolean) => setTyped((t) => ({ ...t, [input.name]: value }));
        if (input.kind === "checkbox") {
          return (
            <label key={input.name} className="fsm-parameter">
              <input
                type="checkbox"
                checked={typed[input.name] === true}
                onChange={(e) => set(e.target.checked)}
              />
              {input.label}
            </label>
          );
        }
        if (input.kind === "choice") {
          return (
            <label key={input.name} className="fsm-parameter">
              {input.label}
              <select value={String(typed[input.name] ?? "")} onChange={(e) => set(e.target.value)}>
                <option value="" />
                {input.options.map((option, index) => (
                  <option key={option} value={String(index)}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          );
        }
        return (
          <label key={input.name} className="fsm-parameter">
            {input.label}
            <input
              type={input.kind === "number" ? "number" : "text"}
              value={String(typed[input.name] ?? "")}
              onChange={(e) => set(e.target.value)}
            />
          </label>
        );
      })}
      <button type="button" disabled={!ready} onClick={() => start(false, values)}>
        Start
      </button>
      <button type="button" disabled={!ready} onClick={() => start(true, values)}>
        Start paused
      </button>
    </div>
  );
}
