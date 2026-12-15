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
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Separator,
} from "@statewalker/ui.view.shadcn";
import {
  ArrowRightIcon,
  BanIcon,
  ChevronsDownIcon,
  DownloadIcon,
  ListTreeIcon,
  OctagonXIcon,
  PlayIcon,
  WorkflowIcon,
} from "lucide-react";
import { type ReactNode, useContext, useEffect, useState } from "react";
import { type ArchiveFormat, ExplorerHostContext } from "./host.ts";
import { StateChart } from "./state-chart.tsx";
import { Badge } from "./ui/badge.tsx";
import { EmptyDescription, Empty as EmptyState } from "./ui/empty.tsx";
import { StatusBadge } from "./ui/status-badge.tsx";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs.tsx";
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
const time = (v: unknown) =>
  typeof v === "number"
    ? new Date(v).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })
    : "";

/** Runs a navigation action of the panel's surface: without a base, as the contract says (the
 * engine refreshes the projection under it). */
function runAction(p: ComponentProps, name: string, context: Record<string, unknown> = {}) {
  return p.client.run(p.surfaceId, { name, context: context as never });
}

/** A panel's empty state: a muted line. */
function Empty({ children }: { children: ReactNode }) {
  return (
    <EmptyState className="p-4 md:p-6">
      <EmptyDescription>{children}</EmptyDescription>
    </EmptyState>
  );
}

/** The processes the person may start, each with a Start button (action `choose`). */
export function ProcessLibrary(p: ComponentProps) {
  const processes = listOf<Models["library"]["processes"][number]>(modelOf(p, "library").processes);
  if (!processes.length) return <Empty>No process you may start.</Empty>;
  return (
    <ul className="flex flex-col gap-3">
      {processes.map((proc, i) => (
        <li key={text(proc.name)} className="flex flex-col items-start gap-1.5">
          {i ? <Separator className="mb-1.5" /> : null}
          <div className="flex items-center gap-2">
            <strong className="font-medium">{text(proc.name)}</strong>
            <Badge variant="outline">v{text(proc.version)}</Badge>
          </div>
          {proc.description ? (
            <p className="text-muted-foreground">{text(proc.description)}</p>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              void runAction(p, A.choose, { process: proc.name } satisfies ChooseInput)
            }
          >
            <PlayIcon data-icon="inline-start" />
            Start {text(proc.name)}
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** The runs with their status and open requests; Open shows one (action `open`). */
export function RunList(p: ComponentProps) {
  const model = modelOf(p, "runs");
  const runs = listOf<Models["runs"]["runs"][number]>(model.runs);
  if (!runs.length) return <Empty>No runs yet.</Empty>;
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
    <p className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
      {shown} of {typeof total === "number" ? total : shown} runs{" "}
      {typeof next === "string" ? (
        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={() => void runAction(p, A.more, { cursor: next } satisfies MoreInput)}
        >
          <ChevronsDownIcon data-icon="inline-start" />
          More
        </Button>
      ) : null}
    </p>
  );
}

function RunTable({ p, runs }: { p: ComponentProps; runs: Models["runs"]["runs"] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Process</TableHead>
          <TableHead>Run</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden 2xl:table-cell">Started</TableHead>
          <TableHead>Open requests</TableHead>
          <TableHead>
            <span className="sr-only">Open</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {runs.map((run) => {
          const requests = listOf<Models["runs"]["runs"][number]["requests"][number]>(run.requests);
          return (
            <TableRow
              key={text(run.run)}
              data-run={text(run.run)}
              data-waiting={requests.length ? "" : undefined}
            >
              <TableCell>
                <span className="font-medium">{text(run.process)}</span>
              </TableCell>
              <TableCell>
                <span
                  className="block max-w-[9ch] truncate font-mono text-xs text-muted-foreground tabular-nums"
                  title={text(run.run)}
                >
                  {text(run.run)}
                </span>
              </TableCell>
              <TableCell>
                <StatusBadge status={text(run.status)} />
              </TableCell>
              <TableCell className="hidden 2xl:table-cell">
                <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                  {time(run.startedAt)}
                </span>
              </TableCell>
              <TableCell>
                {requests.length ? (
                  <ul className="flex flex-col gap-0.5">
                    {requests.map((r) => (
                      <li key={text(r.surface)}>{text(r.message)}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-muted-foreground">–</span>
                )}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  aria-label={`Open run ${text(run.run)}`}
                  onClick={() => void runAction(p, A.open, { run: run.run } satisfies OpenInput)}
                >
                  <ArrowRightIcon data-icon="inline-start" />
                  Open
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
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
    <div className="flex flex-wrap items-center gap-2" data-testid="instance-download">
      {FORMATS.map((format) => (
        <Button
          key={format}
          type="button"
          size="xs"
          variant="outline"
          disabled={state.busy}
          onClick={() => void download(format)}
        >
          <DownloadIcon data-icon="inline-start" />
          Download files ({format})
        </Button>
      ))}
      {state.error ? (
        <span role="status" className="text-xs text-muted-foreground">
          {state.error}
        </span>
      ) : null}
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
    <article className="flex min-w-0 flex-col gap-4" data-run={text(run.run)}>
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold tracking-tight">{text(run.process)}</h2>
        <span
          className="max-w-[14ch] min-w-0 truncate font-mono text-xs text-muted-foreground"
          title={text(run.run)}
        >
          {text(run.run)}
        </span>
        <StatusBadge status={text(run.status)} data-testid="run-status" />
        <span className="flex-1" />
        {live ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              void runAction(p, A.cancel, { run: String(run.run) } satisfies CancelInput)
            }
          >
            <BanIcon data-icon="inline-start" />
            Cancel the run
          </Button>
        ) : null}
        {live ? (
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={() =>
              void runAction(p, A.terminate, { run: String(run.run) } satisfies TerminateInput)
            }
          >
            <OctagonXIcon data-icon="inline-start" />
            Terminate the run
          </Button>
        ) : null}
      </header>
      <Tabs value={view} onValueChange={(v) => setView(v as "process" | "graph")}>
        <TabsList>
          {/* a click picks the tab too: Radix picks it on mousedown, which a synthetic click lacks */}
          <TabsTrigger className="gap-1.5" value="process" onClick={() => setView("process")}>
            <ListTreeIcon data-icon="inline-start" />
            Process
          </TabsTrigger>
          <TabsTrigger className="gap-1.5" value="graph" onClick={() => setView("graph")}>
            <WorkflowIcon data-icon="inline-start" />
            Graph
          </TabsTrigger>
        </TabsList>
        <TabsContent value="process" aria-label="Process" className="mt-3 flex flex-col gap-3">
          {instances.map((instance) => {
            const chart = charts[text(instance.hash)];
            const path = instance.path ?? [];
            const depth = text(instance.instance).split(".").length - 1;
            return (
              <Card
                key={text(instance.instance)}
                data-instance={text(instance.instance)}
                style={{ marginLeft: `${depth * 1.5}rem` }}
              >
                <CardHeader className="p-4">
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    {text(instance.process)}
                    <StatusBadge status={text(instance.status)} />
                  </CardTitle>
                  <CardDescription>
                    <span className="font-mono">{text(instance.instance)}</span>
                    {chart?.description ? ` · ${chart.description}` : null}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 p-4 pt-0">
                  <ol
                    className="flex list-decimal flex-col gap-0.5 pl-5 marker:text-muted-foreground"
                    aria-label="Active states"
                  >
                    {statesAlong(chart, path).map((s) => (
                      <li key={s.key}>
                        <strong className="font-medium">{s.key}</strong>
                        {s.description ? (
                          <span className="text-muted-foreground">: {s.description}</span>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                  <InstanceDownload run={text(run.run)} instance={text(instance.instance)} />
                </CardContent>
              </Card>
            );
          })}
          <RunRequests run={text(run.run)} live={live} requests={requests} />
        </TabsContent>
        <TabsContent value="graph" aria-label="Graph" className="mt-3 flex flex-col gap-4">
          {instances.map((instance) => {
            const chart = charts[text(instance.hash)];
            return chart ? (
              <figure
                key={text(instance.instance)}
                className="flex flex-col gap-2"
                data-instance={text(instance.instance)}
              >
                <figcaption className="text-sm font-medium">
                  {text(instance.process)}{" "}
                  <span className="font-mono text-xs font-normal text-muted-foreground">
                    ({text(instance.instance)})
                  </span>
                </figcaption>
                <StateChart chart={chart as never} path={instance.path ?? []} />
              </figure>
            ) : null;
          })}
        </TabsContent>
      </Tabs>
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
    <section className="flex flex-col gap-3" aria-label="Requests">
      <h3 className="font-semibold">Requests</h3>
      {client ? (
        <ViewsSurfaces
          client={client.stub}
          files={client.files as never}
          empty={<Empty>Nothing asked.</Empty>}
        />
      ) : requests.length ? (
        <ul className="list-disc pl-5 text-sm">
          {requests.map((r) => (
            <li key={text(r.surface)}>{text(r.message)}</li>
          ))}
        </ul>
      ) : (
        <Empty>Nothing asked.</Empty>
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
