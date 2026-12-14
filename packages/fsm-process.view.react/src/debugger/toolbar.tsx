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

/** A process's parameters as its definition gives them: a JSON Schema of type object. */
type ParameterSchema = {
  properties?: Record<string, { type?: string; title?: string; enum?: unknown[] }>;
  required?: string[];
};

/** A parameter's value from what was typed: by its schema's type; undefined when left empty. */
function parameterValue(type: string | undefined, typed: string | boolean | undefined): unknown {
  if (type === "boolean") return typed === true;
  if (typed === undefined || typed === "") return undefined;
  if (type === "number" || type === "integer") return Number(typed);
  return typed;
}

/**
 * Start for a definition: an input per parameter of its schema (a text field, a number field, a
 * checkbox, a choice), Start and Start paused once every required one is given.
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
  const [typed, setTyped] = useState<Record<string, string | boolean>>({});
  const properties = Object.entries(schema?.properties ?? {});
  const required = new Set(schema?.required ?? []);
  const values: Record<string, unknown> = {};
  for (const [name, property] of properties) {
    const value = parameterValue(property.type, typed[name]);
    if (value !== undefined) values[name] = value;
  }
  const ready = [...required].every((name) => values[name] !== undefined);
  return (
    <div className="fsm-toolbar" role="toolbar" aria-label="Commands">
      <span className="fsm-mode">{process}: a definition, no run yet</span>
      {properties.map(([name, property]) => {
        const label = `${property.title ?? name}${required.has(name) ? "*" : ""}`;
        const set = (value: string | boolean) => setTyped((t) => ({ ...t, [name]: value }));
        if (property.type === "boolean") {
          return (
            <label key={name} className="fsm-parameter">
              <input
                type="checkbox"
                checked={typed[name] === true}
                onChange={(e) => set(e.target.checked)}
              />
              {label}
            </label>
          );
        }
        if (Array.isArray(property.enum)) {
          return (
            <label key={name} className="fsm-parameter">
              {label}
              <select value={String(typed[name] ?? "")} onChange={(e) => set(e.target.value)}>
                <option value="" />
                {property.enum.map((v) => (
                  <option key={String(v)} value={String(v)}>
                    {String(v)}
                  </option>
                ))}
              </select>
            </label>
          );
        }
        return (
          <label key={name} className="fsm-parameter">
            {label}
            <input
              type={property.type === "number" || property.type === "integer" ? "number" : "text"}
              value={String(typed[name] ?? "")}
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
