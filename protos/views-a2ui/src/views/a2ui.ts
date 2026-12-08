// PROTOTYPE - throwaway. The wire: A2UI 1.0 messages (trimmed types; @a2ui/web_core 0.15 has the
// full schemas, and the tests check every frame against them) plus the statewalker views profile.
//
//   server → client  createSurface · updateComponents · updateDataModel · deleteSurface
//                    · agentFunctionResponse                                (all plain A2UI 1.0)
//   client → server  action · callAgentFunction("setData")                 (plain A2UI 1.0)
//                    + hello                                                (profile frame)
//
// Profile content rides in A2UI's own extension points: createSurface.metadata.extensions.sw_views
// (per-path conflict policies), action.metadata.extensions.sw_views (the action id). Data paths
// under /meta are conventions: /meta/version (the object version, which actions and versioned
// writes name as their base) and /meta/actions/<name> (the last run's outcome, sent only to the
// connection that ran it).

import type { Json } from "./observable.ts";
import type { FieldPolicy } from "./view-object.ts";

export const A2UI_VERSION = "1.0" as const;
/** The catalog surfaces name: basic components plus `Map`, and the agent-side `setData`. */
export const VIEWS_CATALOG_ID = "https://statewalker.dev/a2ui/views/v1/catalog.json";
/** The extension key of the profile (UAX #31 identifier, not `a2ui_`-prefixed). */
export const PROFILE = "sw_views";
/** The agent-side function a client writes a two-way-bound value with. */
export const SET_DATA = "setData";
export const VERSION_PATH = "/meta/version";
export const actionStatusPath = (name: string) => `/meta/actions/${name}`;

export interface Binding {
  "@path": string;
}

export const isBinding = (v: unknown): v is Binding =>
  typeof v === "object" && v !== null && typeof (v as Binding)["@path"] === "string";

export const bind = (path: string): Binding => ({ "@path": path });

export interface A2uiComponent {
  id: string;
  component: string;
  [prop: string]: unknown;
}

interface Extensible {
  metadata?: { extensions?: Record<string, unknown> };
}

export interface CreateSurface extends Extensible {
  surfaceId: string;
  catalogId?: string;
  components?: A2uiComponent[];
  dataModel?: Json;
}

export type AgentToRenderer =
  | { version: "1.0"; createSurface: CreateSurface }
  | { version: "1.0"; updateComponents: { surfaceId: string; components: A2uiComponent[] } }
  | { version: "1.0"; updateDataModel: { surfaceId: string; path?: string; value?: unknown } }
  | { version: "1.0"; deleteSurface: { surfaceId: string } }
  | {
      version: "1.0";
      agentFunctionResponse: {
        functionCallId: string;
        value?: unknown;
        error?: { code: string; message: string };
      };
    };

export interface ActionMessage extends Extensible {
  name: string;
  surfaceId: string;
  sourceComponentId: string;
  timestamp: string;
  context: Json;
}

export interface FunctionCall {
  "@call": string;
  args?: Json;
}

export type RendererToAgent =
  | { version: "1.0"; action: ActionMessage }
  | {
      version: "1.0";
      callAgentFunction: { surfaceId: string; functionCallId: string; callFunction: FunctionCall };
    }
  | { version: "1.0"; error: { code: string; message: string; surfaceId?: string; path?: string } };

/** The one frame A2UI 1.0 has no message for: who connects, and which surfaces it still shows
 * (so the server re-syncs them instead of creating them again, and deletes the ones gone). */
export interface Hello {
  hello: { clientId: string; knownSurfaces: string[]; supportedCatalogIds?: string[] };
}

export type ServerFrame = AgentToRenderer;
export type ClientFrame = RendererToAgent | Hello;

/** createSurface.metadata.extensions.sw_views */
export interface SurfaceProfile {
  /** Data path → policy; paths not listed are not writable. */
  policies: Record<string, FieldPolicy>;
  /** Where the object version is, for actions' and versioned writes' bases. */
  versionPath: string;
}

/** action.metadata.extensions.sw_views */
export interface ActionProfile {
  actionId: string;
}

/** callAgentFunction setData's args. `functionCallId` is the write id, `<session>-<n>`: the
 * client's session (kept across reconnections) and an increasing number, so a write re-sent after
 * a reconnection is applied once. */
export interface SetDataArgs {
  path: string;
  value: unknown;
  /** For versioned paths: the object version the writer saw. */
  base?: number;
}

/** The outcome of a run, at /meta/actions/<name>, sent only to the runner's connection. */
export interface ActionStatus {
  status: "running" | "done" | "failed";
  error: string;
  actionId: string;
}

// ---- JSON-pointer-ish paths ("/a/b"; "/" or "" is the whole model) -----------------------------

export const pathParts = (path: string) => path.split("/").filter(Boolean);

export function getPath(model: unknown, path: string): unknown {
  let cur = model;
  for (const p of pathParts(path)) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Json)[p];
  }
  return cur;
}

/** Returns the new model (the same object, changed in place, unless `path` is the root). */
export function setPath(model: Json, path: string, value: unknown): Json {
  const ps = pathParts(path);
  if (!ps.length) return structuredClone(value ?? {}) as Json;
  let cur = model;
  for (const p of ps.slice(0, -1)) {
    if (cur[p] === null || typeof cur[p] !== "object") cur[p] = {};
    cur = cur[p] as Json;
  }
  cur[ps[ps.length - 1]] = structuredClone(value);
  return model;
}

/** `inner` is `outer` or below it. */
export function isWithin(inner: string, outer: string): boolean {
  const a = `/${pathParts(inner).join("/")}`;
  const b = `/${pathParts(outer).join("/")}`;
  return b === "/" || a === b || a.startsWith(`${b}/`);
}
