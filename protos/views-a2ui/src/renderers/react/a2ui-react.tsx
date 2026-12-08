// PROTOTYPE - throwaway. A React A2UI renderer on @a2ui/web_core (the statewalker-platform
// pattern): web_core resolves each surface into component nodes with signals, React subscribes to
// them. Edits never touch web_core's data model directly: a writable binding's path goes to the
// client layer (`client.write`), which shows the value at once (pending) and settles it.

import {
  type A2uiMetadata,
  type ComponentNode,
  effect,
  getValue,
  isComponentNode,
  isWritable,
  NodeResolver,
  peekValue,
  ResolvedBinding,
  type Signal,
  type SurfaceModel,
} from "@a2ui/web_core";
import {
  type ComponentType,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import type { A2uiClient, WriteOutcome } from "../../client/index.ts";
import { PROFILE } from "../../views/index.ts";

export interface ComponentProps {
  /** Props with bindings resolved to values (children stay nodes, actions functions). */
  props: Record<string, unknown>;
  node: ComponentNode;
  client: A2uiClient;
  surfaceId: string;
  /** metadata.extensions.sw_views of the component. */
  hints: Record<string, unknown>;
  /** The data path a writable prop is bound to. */
  pathOf(prop: string): string | undefined;
  /** Writes a bound prop through the client layer (undefined: the prop is not writable). */
  write(prop: string, value: unknown): Promise<WriteOutcome> | undefined;
}

export type Registry = Readonly<Record<string, ComponentType<ComponentProps>>>;

const Ctx = createContext<{ surface: SurfaceModel; client: A2uiClient; registry: Registry } | null>(
  null,
);

export function useSignal<T>(s: Signal<T>): T {
  const subscribe = useCallback(
    (onChange: () => void) => {
      let first = true;
      return effect(() => {
        getValue(s);
        if (!first) onChange();
        first = false;
      });
    },
    [s],
  );
  const get = () => peekValue(s);
  return useSyncExternalStore(subscribe, get, get);
}

/** Re-renders on the client's changes of one surface (pending marks, refusals, runs). */
export function useClientChanges(client: A2uiClient, surfaceId?: string): number {
  const [n, setN] = useState(0);
  useEffect(
    () =>
      client.onChange((id) => {
        if (!surfaceId || id === surfaceId) setN((x) => x + 1);
      }),
    [client, surfaceId],
  );
  return n;
}

function unwrap(v: unknown): unknown {
  if (v instanceof ResolvedBinding) return v.value;
  if (Array.isArray(v)) {
    const out = v.map(unwrap);
    return out.every((x, i) => x === v[i]) ? v : out;
  }
  return v;
}

/** A child node of a container (`props.children`, `props.child`). */
export function A2uiNode({ node }: { node: unknown }) {
  if (!isComponentNode(node)) return null;
  return <ResolvedNode node={node} />;
}

export const kids = (children: unknown): ReactNode =>
  Array.isArray(children)
    ? children.map((c, i) => (
        <A2uiNode key={(c as { instanceId?: string })?.instanceId ?? i} node={c} />
      ))
    : null;

function ResolvedNode({ node }: { node: ComponentNode }) {
  const ctx = useContext(Ctx);
  const raw = useSignal(node.props);
  const meta = useSignal(node.metadata) as A2uiMetadata | undefined;
  if (!ctx) return null;
  const Impl = Object.hasOwn(ctx.registry, node.type) ? ctx.registry[node.type] : undefined;
  if (node.state === "pending") return <span data-a2ui-pending={node.componentId} />;
  if (node.state !== "resolved" || !Impl) {
    return <span className="a2ui-refused">[refused: {node.type}]</span>;
  }
  const props = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, unwrap(v)]));
  const binding = (prop: string) => {
    const b = Object.hasOwn(raw, prop) ? raw[prop] : undefined;
    return b instanceof ResolvedBinding && isWritable(b) ? b : undefined;
  };
  const hints = (meta?.extensions?.[PROFILE] as Record<string, unknown>) ?? {};
  return (
    <Impl
      props={props}
      node={node}
      client={ctx.client}
      surfaceId={ctx.surface.id}
      hints={hints}
      pathOf={(prop) => binding(prop)?.path}
      write={(prop, value) => {
        const b = binding(prop);
        return b ? ctx.client.write(ctx.surface.id, b.path, value) : undefined;
      }}
    />
  );
}

/** One surface. A component keeps its identity across updates, so the map is never remounted. */
export function A2uiSurface({
  surface,
  client,
  registry,
}: {
  surface: SurfaceModel;
  client: A2uiClient;
  registry: Registry;
}) {
  const [resolver] = useState(() => new NodeResolver(surface, surface.catalog));
  useEffect(() => () => resolver.dispose(), [resolver]);
  const root = useSignal(resolver.rootNode);
  return (
    <Ctx.Provider value={{ surface, client, registry }}>
      <div className="surface" data-surface={surface.id}>
        {root ? <ResolvedNode node={root} /> : null}
        <Refusals client={client} surfaceId={surface.id} />
      </div>
    </Ctx.Provider>
  );
}

/** This client's refused writes on a surface (only the writer ever learns of them). */
function Refusals({ client, surfaceId }: { client: A2uiClient; surfaceId: string }) {
  useClientChanges(client, surfaceId);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const recent = client.refusals.filter((r) => r.surfaceId === surfaceId && now - r.at < 6000);
  if (!recent.length) return null;
  const r = recent[recent.length - 1];
  return (
    <div className="refusal">
      write {r.path} refused: {r.refusal}
      {r.detail ? ` (${r.detail})` : ""}
    </div>
  );
}

/** Every surface the client shows, in arrival order. */
export function A2uiSurfaces({ client, registry }: { client: A2uiClient; registry: Registry }) {
  const [, setN] = useState(0);
  useEffect(
    () =>
      client.onChange((_id, change) => {
        if (change === "created" || change === "deleted") setN((x) => x + 1);
      }),
    [client],
  );
  const ids = client.surfaceIds();
  if (!ids.length) return <div className="empty">no surfaces yet</div>;
  return (
    <>
      {ids.map((id) => {
        const surface = client.surface(id);
        return surface ? (
          <A2uiSurface
            key={`${id}#${surfaceKey(surface)}`}
            surface={surface}
            client={client}
            registry={registry}
          />
        ) : null;
      })}
    </>
  );
}

const keys = new WeakMap<SurfaceModel, number>();
let nextKey = 1;
function surfaceKey(s: SurfaceModel): number {
  let k = keys.get(s);
  if (k === undefined) {
    k = nextKey++;
    keys.set(s, k);
  }
  return k;
}
