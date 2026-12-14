// The toolbar: Run control at the live edge (continue, pause, the steps), the cursor behind it
// (the same commands move it, and Back), Restart from here; Start for a definition.
import { DEBUGGER_ACTIONS } from "@statewalker/fsm-process.core";
import { useContext, useEffect } from "react";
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
  const { context, control, started } = usePanelModel(p, "toolbar");
  const host = useContext(DebuggerHostContext);
  useEffect(() => {
    if (typeof started === "string" && started) host?.open({ run: started });
  }, [started, host]);

  if (context.mode === "definition") {
    return (
      <PanelShell panel="toolbar" context={context}>
        <div className="fsm-toolbar" role="toolbar" aria-label="Commands">
          <span className="fsm-mode">{text(context.process)}: a definition, no run yet</span>
          <button type="button" onClick={() => void act(p, A.start, {})}>
            Start
          </button>
          <button type="button" onClick={() => void act(p, A.start, { paused: true })}>
            Start paused
          </button>
        </div>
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
