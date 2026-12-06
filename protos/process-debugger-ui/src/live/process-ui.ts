// PROTOTYPE the process-specific UI of a live execution, as an A2UI surface on a port (a MessagePort
// or the window's BroadcastChannel): the widgets the engine's UI layer mounted for the focused
// instance and its ancestors (process-explorer-a2ui's workspace view), re-sent as the engine
// changes. A widget's control comes back as an `intent` action and goes to its mount, so the user's
// decision is logged like the autopilot's.

import { backendChannel } from "../../../process-explorer-a2ui/src/a2ui/channel.ts";
import type { MessagePortLike } from "../../../process-explorer-a2ui/src/a2ui/port.ts";
import { SurfaceWriter } from "../../../process-explorer-a2ui/src/a2ui/surface-writer.ts";
import { ui } from "../../../process-explorer-a2ui/src/a2ui/ui.ts";
import { workspaceView } from "../../../process-explorer-a2ui/src/core/debugger/views.ts";
import { uiLayerOf } from "../../../process-explorer-a2ui/src/core/engine/load.ts";
import type { Execution } from "./execution";

export const PROCESS_UI_SURFACE = "process-ui";

export class ProcessUiBackend {
  private writer: SurfaceWriter;
  private offAction: () => void;
  private offExec: () => void;
  private flash = "";

  constructor(
    readonly exec: Execution,
    port: MessagePortLike,
    private focus: string,
  ) {
    const channel = backendChannel(port);
    this.writer = new SurfaceWriter(channel.send, PROCESS_UI_SURFACE, "main", exec.run.label);
    this.offAction = channel.onAction(({ action }) => {
      if (action.name === "intent") this.intent(action.context);
    });
    this.offExec = exec.onUpdate(() => this.render());
    this.render();
  }

  /** Show the widgets of another instance (and its ancestors). */
  setFocus(instance: string) {
    if (instance === this.focus) return;
    this.focus = instance;
    this.render();
  }

  render() {
    const { engine, options } = this.exec;
    const body = workspaceView(
      { engine, pkg: options.pkg },
      this.exec.engineRun(this.focus) ?? engine.root,
    );
    this.writer.render(ui.column([this.flash && ui.alert(this.flash, "bad"), body], { gap: "md" }));
  }

  dispose() {
    this.offAction();
    this.offExec();
    this.writer.delete();
  }

  /** A widget's control: its intent, with the control's value appended (arrays spread), as a2ui's explorer does. */
  private intent(c: Record<string, unknown>) {
    const name = String(c.intent);
    const value = c.value;
    const args = [
      ...((c.args as unknown[]) ?? []),
      ...(value === undefined ? [] : Array.isArray(value) ? value : [value]),
    ];
    if (name === "steer" && !String(value ?? "").trim()) return;
    const { engine, options } = this.exec;
    const mount = uiLayerOf(engine).mounted.find((m) => m.id === c.mount);
    // Widgets shown after the run ended have no state to report to: their intents only edit the world.
    const intents = options.pkg.handlers.intents as Record<
      string,
      (w: unknown, ...a: unknown[]) => { error?: string } | undefined
    >;
    const result = mount ? mount.intent(name, ...args) : intents[name]?.(engine.world, ...args);
    this.flash = result?.error ?? "";
    if (typeof c.clear === "string") this.writer.setData(c.clear, "");
    engine.changed();
    this.render();
  }
}
