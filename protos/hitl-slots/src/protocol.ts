// Copied from protos/process-explorer-a2ui/src/a2ui/protocol.ts (do not import across prototypes).
// PROTOTYPE A2UI messages (v0.9's shape, trimmed). Everything that crosses between the backend
// (engine, debugger, process packages) and the view is one of these, as JSON.
//
//   backend → view   createSurface · updateComponents · updateDataModel · deleteSurface
//   view → backend   action { surfaceId, name, sourceComponentId, context }
//
// A surface's components are a flat list; `children` / `child` name other component ids, and the
// root has the id "root". A property is a literal or a binding to the surface's data model,
// `{ path: "/a/b" }`. `updateComponents` adds or replaces components by id.
//
// Extension: `createSurface.slot` names the region of the shell a surface goes to.

export interface Binding {
  path: string;
}

export type Bindable<T> = T | Binding;

/** An action a component sends when used. Bindings in `context` are read at the moment of use. */
export interface ActionDef {
  name: string;
  context?: Record<string, unknown>;
}

export interface Component {
  id: string;
  component: string;
  [prop: string]: unknown;
}

export type ServerMessage =
  | { createSurface: { surfaceId: string; slot: string; title?: string } }
  | { updateComponents: { surfaceId: string; components: Component[] } }
  | { updateDataModel: { surfaceId: string; path: string; value: unknown } }
  | { deleteSurface: { surfaceId: string } };

export interface ClientAction {
  action: {
    surfaceId: string;
    name: string;
    sourceComponentId?: string;
    context: Record<string, unknown>;
  };
}

/**
 * A component tree as authored: like a Component, but children are nested nodes instead of ids.
 * `flatten` turns it into the flat list the protocol carries. Node-valued props are `children`
 * (array), `child`, `tabs[].child` and `rows[].cells[]`.
 */
export interface UiNode {
  component: string;
  /** Stable id; derived from the node's position when absent. */
  id?: string;
  children?: Array<UiNode | false | null | undefined | "" | 0>;
  child?: UiNode;
  [prop: string]: unknown;
}

export const isBinding = (v: unknown): v is Binding =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as Binding).path === "string" &&
  Object.keys(v).length === 1;
