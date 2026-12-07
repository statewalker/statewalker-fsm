// PROTOTYPE - throwaway. A stand-in for an A2UI renderer: applies server messages to surfaces,
// lets a "user" edit the data model and click a button, which produces the A2UI action.

import {
  type ClientAction,
  type Component,
  isBinding,
  type ServerMessage,
} from "./a2ui-protocol.ts";

export interface Surface {
  title?: string;
  components: Record<string, Component>;
  data: Record<string, unknown>;
}

const segments = (path: string) => path.split("/").filter(Boolean);

function read(data: unknown, path: string): unknown {
  return segments(path).reduce<unknown>(
    (v, k) => (v as Record<string, unknown> | undefined)?.[k],
    data,
  );
}

function write(
  data: Record<string, unknown>,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const keys = segments(path);
  if (keys.length === 0) return value as Record<string, unknown>;
  let node = data;
  for (const k of keys.slice(0, -1)) {
    if (typeof node[k] !== "object" || node[k] === null) node[k] = {};
    node = node[k] as Record<string, unknown>;
  }
  node[keys[keys.length - 1] as string] = value;
  return data;
}

export class A2uiClient {
  readonly surfaces = new Map<string, Surface>();

  apply(m: ServerMessage) {
    if ("createSurface" in m) {
      this.surfaces.set(m.createSurface.surfaceId, {
        title: m.createSurface.title,
        components: {},
        data: {},
      });
    } else if ("updateComponents" in m) {
      const s = this.surfaces.get(m.updateComponents.surfaceId);
      for (const c of m.updateComponents.components) if (s) s.components[c.id] = c;
    } else if ("updateDataModel" in m) {
      const s = this.surfaces.get(m.updateDataModel.surfaceId);
      if (s)
        s.data = write(s.data, m.updateDataModel.path, structuredClone(m.updateDataModel.value));
    } else {
      this.surfaces.delete(m.deleteSurface.surfaceId);
    }
  }

  /** The user edits the field bound to `path`. */
  setValue(surfaceId: string, path: string, value: unknown) {
    const s = this.surfaces.get(surfaceId);
    if (s) s.data = write(s.data, path, value);
  }

  get(surfaceId: string, path: string) {
    return read(this.surfaces.get(surfaceId)?.data, path);
  }

  /** The user clicks a button: its action's context bindings are read now. */
  click(surfaceId: string, componentId: string): ClientAction {
    const s = this.surfaces.get(surfaceId);
    const action = s?.components[componentId]?.action as {
      name: string;
      context?: Record<string, unknown>;
    };
    if (!s || !action) throw new Error(`no action at ${surfaceId}#${componentId}`);
    const context = Object.fromEntries(
      Object.entries(action.context ?? {}).map(([k, v]) => [
        k,
        isBinding(v) ? structuredClone(read(s.data, v.path)) : v,
      ]),
    );
    return { action: { surfaceId, name: action.name, sourceComponentId: componentId, context } };
  }
}
