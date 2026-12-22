// What every debugger panel shares: its model read from the surface's props (typed by the core's
// contract), its actions run through the client stub, and the host that opens another target.
import {
  CONTEXT_FIELD,
  DEBUGGER_FIELDS,
  type DebuggerContext,
  type DebuggerModels,
  type DebuggerPanel,
  type DebuggerTarget,
  isStamp,
  stampTime,
} from "@statewalker/fsm.process";
import type { ComponentProps } from "@statewalker/webrun-views-react";
import { CircleAlertIcon } from "lucide-react";
import { createContext, type ReactNode, useEffect, useState } from "react";
import type { ExplorerHost } from "../host.ts";
import { Alert, AlertDescription } from "../ui/alert.tsx";
import { EmptyDescription, Empty as EmptyState } from "../ui/empty.tsx";

/**
 * What a debugger needs from its host: opening another target (the run a Start created), and,
 * optionally, opening a run's folder as one archive (the History list's downloads at an entry;
 * absent, it offers none).
 */
export type DebuggerHost = {
  open(target: DebuggerTarget): void;
  openArchive?: ExplorerHost["openArchive"];
};

export const DebuggerHostContext = createContext<DebuggerHost | undefined>(undefined);

/** The panels' titles: each panel is a region of that name. */
export const PANEL_TITLES: Record<DebuggerPanel, string> = {
  toolbar: "Run control",
  timeline: "Timeline",
  history: "History",
  tree: "Run tree",
  chart: "State chart",
  data: "Data",
  watches: "Watches",
  breakpoints: "Breakpoints",
  held: "Held events",
  console: "Query console",
};

export type PanelModel<P extends DebuggerPanel> = Partial<DebuggerModels[P]> & {
  context: Partial<DebuggerContext>;
};

/**
 * A panel's model (each field possibly absent), read from the client stub's data model of the
 * panel's surface and re-read on each of its data changes. Not from the bound props: the mirror
 * feeds web_core a change deep inside an object field as a change of that inner path, and a
 * binding to the field does not see it.
 */
export function usePanelModel<P extends DebuggerPanel>(p: ComponentProps, panel: P): PanelModel<P> {
  const [, setN] = useState(0);
  useEffect(
    () =>
      p.client.onChange((id, change) => {
        if (id === p.surfaceId && change === "data") setN((n) => n + 1);
      }),
    [p.client, p.surfaceId],
  );
  const data = p.client.model(p.surfaceId) as Record<string, unknown>;
  const source = data && typeof data === "object" ? data : p.props;
  const fields = Object.keys(DEBUGGER_FIELDS[panel]);
  const model = Object.fromEntries(fields.map((f) => [f, source[f] ?? undefined]));
  const context = source[CONTEXT_FIELD];
  return {
    ...model,
    context: (typeof context === "object" && context !== null
      ? context
      : {}) as Partial<DebuggerContext>,
  } as PanelModel<P>;
}

/** Runs an action of the panel's surface (no base: the engine refreshes projections under it). */
export function act(p: ComponentProps, name: string, value?: unknown) {
  return p.client.run(p.surfaceId, {
    name,
    context: (value === undefined ? {} : { value }) as never,
  });
}

export const listOf = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export const text = (v: unknown) =>
  v === undefined || v === null ? "" : typeof v === "string" ? v : JSON.stringify(v);

/** A stamp's time of day (UTC, to the millisecond), from core's stamp format. */
export function stampClock(stamp: string | undefined): string {
  if (!isStamp(stamp)) return "";
  return new Date(stampTime(stamp)).toISOString().slice(11, 23);
}

/** Whether the run's Run control may be driven from this panel (a live run). */
export const isLive = (context: Partial<DebuggerContext>) => context.live === true;

/** The panel's shell: a labelled region with the debugger's mode on it. */
export function PanelShell({
  panel,
  context,
  children,
}: {
  panel: DebuggerPanel;
  context: Partial<DebuggerContext>;
  children: ReactNode;
}) {
  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      data-panel-body={panel}
      data-mode={context.mode ?? ""}
      data-picked={context.picked ? `${context.picked.instance}/${context.picked.state}` : ""}
    >
      {children}
      {context.problem ? (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertDescription>{context.problem}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}

/** A panel's empty state. */
export function PanelEmpty({ children }: { children: ReactNode }) {
  return (
    <EmptyState className="p-4 md:p-6">
      <EmptyDescription>{children}</EmptyDescription>
    </EmptyState>
  );
}
