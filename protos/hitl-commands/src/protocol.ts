// PROTOTYPE - copied (trimmed) from protos/process-explorer-a2ui/src/a2ui/protocol.ts: A2UI v0.9's
// message shapes. backend -> view: createSurface, updateComponents, updateDataModel,
// deleteSurface; view -> backend: action { surfaceId, name, context }. Flat component list,
// root id "root", bindings `{ path }`.

export interface Binding {
  path: string;
}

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

export const isBinding = (v: unknown): v is Binding =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as Binding).path === "string" &&
  Object.keys(v).length === 1;
