// The explorer's projection as plain functions over the engine API for one actor
// (statewalker/statewalker-root#784): what each surface holds (`ExplorerModels`) and what each
// action does, without a view hub, a connection or a refresh queue. The explorer (explorer.ts)
// serves them over its own hub; a host with view objects of its own (the platform's fragment,
// statewalker-root#785) calls them from its view types.

import type { FieldSchema } from "@statewalker/webrun-views";
import type {
  AccessTarget,
  Act,
  InstanceSnapshot,
  JsonSchema,
  RequestProperty,
} from "../core/index.ts";
import type { ActorApi, ProcessDefinition, RunInfo } from "../debug/index.ts";
import type { ProcessState } from "../definitions/index.ts";
import { surfaceIdOf } from "../hitl/index.ts";
import { requestSurfaces } from "../views/index.ts";
import {
  type ExplorerModels,
  type LibraryProcess,
  type OpenRequest,
  RUNS_PAGE,
  type RunInstance,
  type RunListEntry,
  type RunsPage,
  type StartProcess,
} from "./contract.ts";

/** A run's place in the runs list (newest first, then by id): the cursor `more` names. */
export const cursorOf = (r: RunInfo) => `${String(r.startedAt ?? 0).padStart(16, "0")}:${r.run}`;

/** The runs list's order: newest first, then by id. */
export const newestFirst = (a: RunInfo, b: RunInfo) => {
  const [x, y] = [cursorOf(a), cursorOf(b)];
  return x < y ? 1 : x > y ? -1 : 0;
};

/** `library`: the processes the actor may start, each with its newest definition. */
export async function readLibrary(api: ActorApi): Promise<LibraryProcess[]> {
  const processes: LibraryProcess[] = [];
  for (const entry of await api.processes()) {
    const newest = entry.hashes[entry.hashes.length - 1];
    const def = await api.definition(newest).catch(() => undefined);
    if (!def) continue;
    processes.push({
      name: entry.name,
      hash: newest,
      hashes: entry.hashes,
      version: def.version,
      description: def.description,
    });
  }
  return processes;
}

/** A live run's open requests (none when its state data cannot be read). */
export async function openRequests(api: ActorApi, run: string): Promise<OpenRequest[]> {
  const items = await api.stateData(run).catch(() => []);
  return items.flatMap(({ instance, record }) =>
    record.type === "request" && record.request.status === "open"
      ? [
          {
            instance,
            state: record.state,
            visit: record.visit,
            key: record.key,
            kind: record.request.kind,
            message: record.request.message,
            surface: surfaceIdOf(instance, record),
          },
        ]
      : [],
  );
}

export type RunsOptions = {
  /** Runs shown at first ({@link RUNS_PAGE}). */
  runsPage?: number;
  /** The cursor of the oldest run a `more` reached: the rows down to it stay shown. */
  floor?: string;
};

/**
 * `runs`: the newest runs, a page of them or down to `floor` (rows a `more` added stay while
 * newer runs come in on top), and where they stand in every run. `listed` is every run the actor
 * may read, newest first: what {@link floorAfter} finds the next page in.
 */
export async function readRuns(
  api: ActorApi,
  { runsPage = RUNS_PAGE, floor }: RunsOptions = {},
): Promise<{ listed: RunInfo[]; model: ExplorerModels["runs"] }> {
  const listed = (await api.runs()).sort(newestFirst);
  let shown = Math.min(listed.length, runsPage);
  if (floor !== undefined) {
    const below = listed.findIndex((r) => cursorOf(r) < floor);
    shown = Math.max(shown, below < 0 ? listed.length : below);
  }
  const runs: RunListEntry[] = [];
  for (const info of listed.slice(0, shown)) {
    // Requests are read for the live runs shown only.
    const requests = info.live ? await openRequests(api, info.run) : [];
    runs.push({ ...info, requests });
  }
  const page: RunsPage = { total: listed.length };
  if (shown < listed.length && shown > 0) page.next = cursorOf(listed[shown - 1]);
  return { listed, model: { runs, page } };
}

/**
 * `more {cursor}`: the floor that shows the page of runs after `cursor` in `listed`, or `floor`
 * as it was when that is lower (a floor never rises) or when nothing is past the cursor.
 */
export function floorAfter(
  listed: RunInfo[],
  cursor: string,
  runsPage: number = RUNS_PAGE,
  floor?: string,
): string | undefined {
  const after = listed.findIndex((r) => cursorOf(r) < cursor);
  if (after < 0) return floor;
  const next = cursorOf(listed[Math.min(after + runsPage, listed.length) - 1]);
  return floor === undefined || next < floor ? next : floor;
}

/**
 * `run`: one run, its instances, open requests and the charts of its processes by hash. `charts`
 * caches the charts read (a definition never changes under its hash).
 */
export async function readRun(
  api: ActorApi,
  run: string,
  charts: Map<string, ProcessState> = new Map(),
): Promise<ExplorerModels["run"]> {
  const info = await api.run(run);
  const instances = (await api.instances(run)).map(runInstanceOf);
  const hashes = [...new Set(instances.map((i) => i.hash))];
  for (const hash of hashes) {
    if (charts.has(hash)) continue;
    const def = await api.definition(hash, { run }).catch(() => undefined);
    if (def) charts.set(hash, def.chart);
  }
  const shown = Object.fromEntries(
    hashes.flatMap((h) => (charts.has(h) ? [[h, charts.get(h) as ProcessState]] : [])),
  );
  const requests = info.live ? await openRequests(api, run) : [];
  return { run: info, instances, requests, charts: shown };
}

/** A Start form's parameter: the draft field that holds it and how it is drawn and read. */
export type StartParameter = {
  key: string;
  property: JsonSchema;
  /** The draft's field name (`draft_<key>`); the form shows it at `draftPath(key)`. */
  field: string;
  /** Not a scalar: typed as JSON text. */
  json: boolean;
  schema: FieldSchema;
  initial: unknown;
  required: boolean;
};

/** Whether the request forms' drafts hold a parameter as it is (a scalar or an enum). */
const isScalar = (p: JsonSchema) =>
  p.type === "string" || p.type === "number" || p.type === "integer" || p.type === "boolean";

const asProperty = (p: JsonSchema) => p as unknown as RequestProperty;

/** `choose`: the Start form of a process's definition: the process, and a draft per parameter. */
export function startForm(definition: ProcessDefinition): {
  process: StartProcess;
  parameters: StartParameter[];
} {
  const required = new Set(definition.parameters?.required ?? []);
  const parameters = Object.entries(definition.parameters?.properties ?? {}).map(
    ([key, property]): StartParameter => {
      const json = !isScalar(property);
      return {
        key,
        property,
        field: `draft_${key}`,
        json,
        schema: json
          ? { type: "string", ...(property.title ? { title: property.title } : {}) }
          : requestSurfaces.draft.schema(asProperty(property)),
        initial: json
          ? property.default === undefined
            ? ""
            : JSON.stringify(property.default)
          : requestSurfaces.draft.toInput(asProperty(property), property.default),
        required: required.has(key),
      };
    },
  );
  const { name, hash, version, description } = definition;
  return { process: { name, hash, version, description }, parameters };
}

/**
 * `start`: the parameters a Start form's drafts hold (`value` reads a draft field), typed;
 * undefined values are left out. Throws a `RangeError` for a JSON draft that is not JSON.
 */
export function parametersFrom(
  parameters: readonly StartParameter[],
  value: (field: string) => unknown,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const { key, property, field, json } of parameters) {
    const raw = value(field);
    let parsed: unknown;
    if (json) {
      if (typeof raw === "string" && raw.trim()) {
        try {
          parsed = JSON.parse(raw);
        } catch {
          throw new RangeError(`${property.title ?? key} is not JSON`);
        }
      }
    } else parsed = requestSurfaces.draft.fromInput(asProperty(property), raw);
    if (parsed !== undefined) out[key] = parsed;
  }
  return out;
}

/**
 * `cancel {run}` and `terminate {run}`: ends a live run (`run.cancel`, `run.terminate`). The act is
 * checked first with `can`, so a refusal is the action's outcome: the API refuses it again, and
 * audits it, once (this throws its error). A run that is not live is refused `invalid`. Otherwise
 * `ended` resolves once the run ended (a cancel waits for its grace period).
 */
export async function endRun(
  api: ActorApi,
  how: "cancel" | "terminate",
  run: string,
  can: (act: Act, target: AccessTarget) => boolean | Promise<boolean>,
): Promise<{ refusal: "invalid"; detail: string } | { ended: Promise<RunInfo> }> {
  const info = await api.run(run);
  if (!info.live) return { refusal: "invalid", detail: `run ${run} is not live` };
  if (!(await can(`run.${how}`, { run, process: info.process }))) await api[how](run);
  return { ended: api[how](run) };
}

/**
 * A run's instance as the explorer shows it: its status, active path and parent, and the cleanups
 * that failed for good (statewalker-root#695), with their errors.
 */
export function runInstanceOf(s: InstanceSnapshot): RunInstance {
  const failed = (s.cleanups ?? []).filter((c) => c.failed);
  return {
    instance: s.instance,
    process: s.process,
    hash: s.hash,
    status: s.status,
    path: s.machine.path,
    ...(s.parent ? { parent: s.parent } : {}),
    ...(failed.length
      ? {
          failedCleanups: failed.map((c) => ({
            state: c.state,
            visit: c.visit,
            key: c.key,
            kind: c.kind,
            error: c.error ?? "",
          })),
        }
      : {}),
  };
}
