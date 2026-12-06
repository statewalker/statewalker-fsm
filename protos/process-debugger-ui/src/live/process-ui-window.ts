// PROTOTYPE the debugger's end of the process UI window: any page of this origin opened with
// `?view=process-ui` (by the Process UI button or by hand). Both ends meet on a BroadcastChannel,
// so neither needs the other's window: the window says it is ready, the debugger page says hello
// when it (re)loads, and either way the debugger re-sends the whole surface. The window follows the
// run and the focused instance of variant F.

import type { Execution } from "./execution";
import { ProcessUiBackend } from "./process-ui";

export const PROCESS_UI_CHANNEL = "process-ui";
/** window → debugger: send me everything */
export const PROCESS_UI_READY = "process-ui:ready";
/** debugger → window: a debugger page is (back) here */
export const PROCESS_UI_HELLO = "process-ui:hello";
/** debugger → window: no execution to show */
export const PROCESS_UI_IDLE = "process-ui:idle";
/** debugger → window: the debugger page is going away */
export const PROCESS_UI_BYE = "process-ui:bye";

let exec: Execution | undefined;
let focus = "";
let backend: ProcessUiBackend | undefined;
/** a window said it is ready: only then is the surface rendered */
let windowSeen = false;

let channel: BroadcastChannel | undefined;
/** the popup the debugger opened (a window opened by hand stays open) */
let popup: Window | null = null;

/** Send the window the current execution's surface, from scratch. */
function connect() {
  backend?.dispose();
  backend = undefined;
  if (!channel || !windowSeen) return;
  if (exec) backend = new ProcessUiBackend(exec, channel, focus);
  else channel.postMessage({ type: PROCESS_UI_IDLE });
}

/** The debugger's end, started by the debugger only: the window's page imports this module too. */
function listen() {
  if (channel || typeof BroadcastChannel === "undefined") return;
  channel = new BroadcastChannel(PROCESS_UI_CHANNEL);
  channel.addEventListener("message", (e) => {
    if (e.data?.type !== PROCESS_UI_READY) return;
    windowSeen = true;
    connect();
  });
  channel.postMessage({ type: PROCESS_UI_HELLO });
  window.addEventListener("pagehide", () => channel?.postMessage({ type: PROCESS_UI_BYE }));
}

/** Open (or bring up) the window; it connects once its page is ready. */
export function openProcessUi() {
  const url = new URL(location.href);
  url.search = "?view=process-ui";
  popup = window.open(url, "process-ui", "popup,width=760,height=900");
  popup?.focus();
}

export function closeProcessUi() {
  popup?.close();
  popup = null;
}

/** What the window shows: the widgets of `instance` (and its ancestors) in `execution`. */
export function followProcessUi(execution: Execution | undefined, instance: string) {
  listen();
  focus = instance;
  if (execution === exec) backend?.setFocus(instance);
  else {
    exec = execution;
    connect();
  }
}
