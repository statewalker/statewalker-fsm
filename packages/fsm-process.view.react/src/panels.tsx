// The explorer's panels: catalog components rendering the surfaces the engine's explorer serves
// (fsm-process.core, "The explorer"). Each reads its surface's data model and runs the surface's
// actions through the client stub, as every A2UI action goes.

import {
  EXPLORER_ACTIONS as A,
  type CancelInput,
  type ChooseInput,
  EXPLORER_COMPONENTS,
  EXPLORER_FIELDS,
  type ExplorerModels,
  formatRunFolderUri,
  type MoreInput,
  type OpenInput,
  type ProcessState,
  type ProjectedSurface,
  type TerminateInput,
} from "@statewalker/fsm-process.core";
import { ClientStub } from "@statewalker/fsm-process.core/views";
import { useContext, useEffect, useState } from "react";
import { type ArchiveFormat, ExplorerHostContext } from "./host.ts";
import { StateChart } from "./state-chart.tsx";
import { bindable, type ComponentProps, ViewsSurfaces } from "./view-renderer/index.ts";

type Models = ExplorerModels;
/** A projected surface's model as its component's props carry it (each field possibly absent). */
const modelOf = <S extends ProjectedSurface>(p: ComponentProps, surface: S) =>
  Object.fromEntries(Object.keys(EXPLORER_FIELDS[surface]).map((f) => [f, p.props[f]])) as Partial<
    Models[S]
  >;

/** A list of the surface's data model (absent or not a list: none). */
const listOf = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const text = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const time = (v: unknown) => (typeof v === "number" ? new Date(v).toLocaleString() : "");

/** Runs a navigation action of the panel's surface: without a base, as the contract says (the
 * engine refreshes the projection under it). */
function runAction(p: ComponentProps, name: string, context: Record<string, unknown> = {}) {
  return p.client.run(p.surfaceId, { name, context: context as never });
}

/** The processes the person may start, each with a Start button (action `choose`). */
export function ProcessLibrary(p: ComponentProps) {
  const processes = listOf<Models["library"]["processes"][number]>(modelOf(p, "library").processes);
  if (!processes.length) return <p className="fsm-empty">No process you may start.</p>;
  return (
    <ul className="fsm-processes">
      {processes.map((proc) => (
        <li key={text(proc.name)} className="fsm-process">
          <strong>{text(proc.name)}</strong>{" "}
          <span className="fsm-version">v{text(proc.version)}</span>
          <p>{text(proc.description)}</p>
          <button
            type="button"
            onClick={() =>
              void runAction(p, A.choose, { process: proc.name } satisfies ChooseInput)
            }
          >
            Start {text(proc.name)}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The runs with their status and open requests; Open shows one (action `open`). */
export function RunList(p: ComponentProps) {
  const model = modelOf(p, "runs");
  const runs = listOf<Models["runs"]["runs"][number]>(model.runs);
  if (!runs.length) return <p className="fsm-empty">No runs yet.</p>;
  return (
    <>
      <RunTable p={p} runs={runs} />
      <RunsPageOf p={p} shown={runs.length} page={model.page} />
    </>
  );
}

/** How many runs are shown of all, and More for the next page (action `more`). */
function RunsPageOf({ p, shown, page }: { p: ComponentProps; shown: number; page: unknown }) {
  const { total, next } = (page ?? {}) as Partial<Models["runs"]["page"]>;
  return (
    <p className="fsm-runs-page">
      {shown} of {typeof total === "number" ? total : shown} runs{" "}
      {typeof next === "string" ? (
        <button
          type="button"
          onClick={() => void runAction(p, A.more, { cursor: next } satisfies MoreInput)}
        >
          More
        </button>
      ) : null}
    </p>
  );
}

function RunTable({ p, runs }: { p: ComponentProps; runs: Models["runs"]["runs"] }) {
  return (
    <table className="fsm-runs">
      <thead>
        <tr>
          <th>Process</th>
          <th>Run</th>
          <th>Status</th>
          <th>Started</th>
          <th>Open requests</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {runs.map((run) => {
          const requests = listOf<Models["runs"]["runs"][number]["requests"][number]>(run.requests);
          return (
            <tr
              key={text(run.run)}
              data-run={text(run.run)}
              className={requests.length ? "fsm-run fsm-waiting" : "fsm-run"}
            >
              <td>{text(run.process)}</td>
              <td className="fsm-run-id">{text(run.run)}</td>
              <td className={`fsm-status fsm-status-${text(run.status)}`}>{text(run.status)}</td>
              <td>{time(run.startedAt)}</td>
              <td>
                {requests.length ? (
                  <ul>
                    {requests.map((r) => (
                      <li key={text(r.surface)}>{text(r.message)}</li>
                    ))}
                  </ul>
                ) : (
                  "–"
                )}
              </td>
              <td>
                <button
                  type="button"
                  aria-label={`Open run ${text(run.run)}`}
                  onClick={() => void runAction(p, A.open, { run: run.run } satisfies OpenInput)}
                >
                  Open
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** The states of a chart along a path (from the chart's own key down). */
function statesAlong(chart: ProcessState | undefined, path: string[]): ProcessState[] {
  const out: ProcessState[] = [];
  let level: ProcessState | undefined = chart;
  for (const key of path.slice(1)) {
    level = level?.states?.find((s) => s.key === key);
    if (!level) break;
    out.push(level);
  }
  return out;
}

/** Saves bytes as a file the browser downloads. */
async function saveAs(name: string, type: string, content: AsyncIterable<Uint8Array>) {
  const parts: Uint8Array[] = [];
  for await (const part of content) parts.push(part);
  const url = URL.createObjectURL(new Blob(parts as BlobPart[], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.style.display = "none";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const FORMATS: ArchiveFormat[] = ["zip", "tar.gz"];

/**
 * Downloads an instance's files (its data and inputs) as one archive, made on the fly by the
 * engine (statewalker-root#649); shown when the host can open archives.
 */
export function InstanceDownload({ run, instance }: { run: string; instance: string }) {
  const host = useContext(ExplorerHostContext);
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});
  if (!host?.openArchive) return null;
  const openArchive = host.openArchive.bind(host);
  const download = async (format: ArchiveFormat) => {
    setState({ busy: true });
    try {
      const uri = formatRunFolderUri({ scope: instance, path: "" });
      const opened = await openArchive(run, uri, format);
      await saveAs(opened.name, opened.type, opened.content);
      setState({});
    } catch (error) {
      const code = (error as { code?: unknown })?.code;
      setState({
        error:
          code === "not-found"
            ? "No files to download."
            : String((error as Error)?.message ?? error),
      });
    }
  };
  return (
    <div className="fsm-download" data-testid="instance-download">
      {FORMATS.map((format) => (
        <button
          key={format}
          type="button"
          disabled={state.busy}
          onClick={() => void download(format)}
        >
          Download files ({format})
        </button>
      ))}
      {state.error ? <span role="status">{state.error}</span> : null}
    </div>
  );
}

/** One run: process-centred by default (where each instance stands and what it asks), with the
 * graph view (each process's chart, its active path highlighted) as the second view. */
export function RunView(p: ComponentProps) {
  const model = modelOf(p, "run");
  const run = (model.run ?? {}) as Partial<Models["run"]["run"]>;
  const instances = listOf<Models["run"]["instances"][number]>(model.instances);
  const requests = listOf<Models["run"]["requests"][number]>(model.requests);
  const charts = model.charts ?? {};
  const [view, setView] = useState<"process" | "graph">("process");
  if (!run.run) return null;
  const live = run.live === true;
  return (
    <article className="fsm-run-view" data-run={text(run.run)}>
      <header>
        <h2>
          {text(run.process)} <span className="fsm-run-id">{text(run.run)}</span>
        </h2>
        <span className={`fsm-status fsm-status-${text(run.status)}`} data-testid="run-status">
          {text(run.status)}
        </span>
        {live ? (
          <button
            type="button"
            onClick={() =>
              void runAction(p, A.cancel, { run: String(run.run) } satisfies CancelInput)
            }
          >
            Cancel the run
          </button>
        ) : null}
        {live ? (
          <button
            type="button"
            onClick={() =>
              void runAction(p, A.terminate, { run: String(run.run) } satisfies TerminateInput)
            }
          >
            Terminate the run
          </button>
        ) : null}
      </header>
      <div role="tablist" className="fsm-tabs">
        <button
          type="button"
          role="tab"
          aria-selected={view === "process"}
          onClick={() => setView("process")}
        >
          Process
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "graph"}
          onClick={() => setView("graph")}
        >
          Graph
        </button>
      </div>
      {view === "process" ? (
        <section className="fsm-process-view" role="tabpanel" aria-label="Process">
          {instances.map((instance) => {
            const chart = charts[text(instance.hash)];
            const path = instance.path ?? [];
            const depth = text(instance.instance).split(".").length - 1;
            return (
              <div
                key={text(instance.instance)}
                className="fsm-instance"
                data-instance={text(instance.instance)}
                style={{ marginLeft: `${depth * 1.5}em` }}
              >
                <h3>
                  {text(instance.process)}{" "}
                  <span
                    className={`fsm-status fsm-status-${text(instance.status)}`}
                    data-status={text(instance.status)}
                  >
                    {text(instance.status)}
                  </span>
                </h3>
                {chart?.description ? <p>{chart.description}</p> : null}
                <InstanceDownload run={text(run.run)} instance={text(instance.instance)} />
                <ol className="fsm-path" aria-label="Active states">
                  {statesAlong(chart, path).map((s) => (
                    <li key={s.key}>
                      <strong>{s.key}</strong>
                      {s.description ? `: ${s.description}` : ""}
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
          <RunRequests run={text(run.run)} live={live} requests={requests} />
        </section>
      ) : (
        <section className="fsm-graph-view" role="tabpanel" aria-label="Graph">
          {instances.map((instance) => {
            const chart = charts[text(instance.hash)];
            return chart ? (
              <figure key={text(instance.instance)} data-instance={text(instance.instance)}>
                <figcaption>
                  {text(instance.process)} ({text(instance.instance)})
                </figcaption>
                <StateChart chart={chart as never} path={instance.path ?? []} />
              </figure>
            ) : null;
          })}
        </section>
      )}
    </article>
  );
}

/**
 * The open requests of a live run, answerable: the run's own state views over a connection the
 * host gives (without a host, their messages only).
 */
export function RunRequests({
  run,
  live,
  requests,
}: {
  run: string;
  live: boolean;
  requests: Models["run"]["requests"];
}) {
  const host = useContext(ExplorerHostContext);
  const [client, setClient] = useState<{ stub: ClientStub; files?: unknown }>();
  useEffect(() => {
    if (!host || !live) return;
    const connection = host.connectRun(run);
    const stub = new ClientStub(`explorer-${run}`);
    stub.connect(connection.port);
    setClient({ stub, files: connection.files });
    return () => {
      stub.close();
      connection.close?.();
      setClient(undefined);
    };
  }, [host, run, live]);
  if (!live) return null;
  return (
    <section className="fsm-requests" aria-label="Requests">
      <h3>Requests</h3>
      {client ? (
        <ViewsSurfaces client={client.stub} files={client.files as never} />
      ) : requests.length ? (
        <ul>
          {requests.map((r) => (
            <li key={text(r.surface)}>{text(r.message)}</li>
          ))}
        </ul>
      ) : (
        <p className="fsm-empty">Nothing asked.</p>
      )}
    </section>
  );
}

/** A panel's catalog schema: its component name and a bindable prop per projected field. */
function panelSchema(surface: ProjectedSurface) {
  const fields = EXPLORER_FIELDS[surface] as Record<string, "array" | "object">;
  return {
    type: "object",
    properties: {
      component: { const: EXPLORER_COMPONENTS[surface] },
      ...Object.fromEntries(Object.entries(fields).map(([f, type]) => [f, bindable({ type })])),
    },
    required: ["component", ...Object.keys(fields)],
  };
}

/** The panels as catalog entries, by the contract's component names (their JSON schemas let
 * web_core resolve their bindings). */
export const explorerComponents = {
  [EXPLORER_COMPONENTS.library]: { render: ProcessLibrary, schema: panelSchema("library") },
  [EXPLORER_COMPONENTS.runs]: { render: RunList, schema: panelSchema("runs") },
  [EXPLORER_COMPONENTS.run]: { render: RunView, schema: panelSchema("run") },
};
