// PROTOTYPE backend side of a surface: author a whole component tree on every change, send only
// what changed. `flatten` gives every node a stable id (its position, or its own `id`), so an
// unchanged node keeps its id and its JSON, and is not sent again.

import type { Component, ServerMessage, UiNode } from "./protocol";

const isNode = (v: unknown): v is UiNode =>
  typeof v === "object" && v !== null && typeof (v as UiNode).component === "string";
const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The tree as the protocol's flat list; the root's id is "root". Node-valued props become ids. */
export function flatten(root: UiNode): Component[] {
  const out: Component[] = [];
  const used = new Set<string>();
  const visit = (node: UiNode, id: string): string => {
    if (used.has(id)) throw new Error(`duplicate component id "${id}"`);
    used.add(id);
    const comp: Component = { id, component: node.component };
    for (const [k, v] of Object.entries(node))
      if (k !== "component" && k !== "id") comp[k] = map(v, `${id}/${k}`, k === "children");
    out.push(comp);
    return id;
  };
  const map = (v: unknown, base: string, isChildren = false): unknown => {
    if (isNode(v)) return visit(v, v.id ?? base);
    if (Array.isArray(v)) {
      const items = isChildren ? v.filter(Boolean) : v;
      return items.map((x, i) => map(x, `${base}${i}`));
    }
    if (isPlain(v))
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, map(x, `${base}.${k}`)]));
    return v;
  };
  visit(root, "root");
  return out;
}

export class SurfaceWriter {
  private last = new Map<string, string>();

  constructor(
    private send: (msg: ServerMessage) => void,
    readonly surfaceId: string,
    slot: string,
    title?: string,
  ) {
    send({ createSurface: { surfaceId, slot, title } });
  }

  /** Send the components of `root` that differ from what the view already has. */
  render(root: UiNode) {
    const changed = flatten(root).filter((c) => {
      const json = JSON.stringify(c);
      if (this.last.get(c.id) === json) return false;
      this.last.set(c.id, json);
      return true;
    });
    if (changed.length)
      this.send({ updateComponents: { surfaceId: this.surfaceId, components: changed } });
  }

  setData(path: string, value: unknown) {
    this.send({ updateDataModel: { surfaceId: this.surfaceId, path, value } });
  }

  delete() {
    this.send({ deleteSurface: { surfaceId: this.surfaceId } });
  }
}
