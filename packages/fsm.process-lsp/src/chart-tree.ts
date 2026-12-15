// A process chart (`process.fsm.json`) as a syntax tree with offsets, read tolerantly so a chart
// being typed still has one.
import { findNodeAtLocation, type Node, parseTree } from "jsonc-parser";

/** The chart file of a process folder. */
export const CHART_FILE = "process.fsm.json";
/** The manifest file of a process folder. */
export const MANIFEST_FILE = "process.json";

/** The tree of `text`; undefined when nothing parses. */
export const treeOf = (text: string): Node | undefined => parseTree(text) ?? undefined;

/** The value node of property `name` of an object node. */
export const propertyOf = (object: Node | undefined, name: string): Node | undefined =>
  object?.type === "object" ? findNodeAtLocation(object, [name]) : undefined;

/** A state object's `key`, when it is a string. */
export const keyOf = (state: Node | undefined): string | undefined => {
  const key = propertyOf(state, "key");
  return key?.type === "string" ? (key.value as string) : undefined;
};

/** The child state objects of a state object. */
export const childrenOf = (state: Node | undefined): Node[] =>
  (propertyOf(state, "states")?.children ?? []).filter((c) => c.type === "object");

/**
 * The state objects along a state path whose first key is the chart's root: the deepest one found
 * last. Stops at the first key with no matching child.
 */
export function statesAlong(root: Node | undefined, path: string[]): Node[] {
  if (root?.type !== "object" || !path.length) return [];
  const out = [root];
  for (const key of path.slice(1)) {
    const next = childrenOf(out[out.length - 1]).find((c) => keyOf(c) === key);
    if (!next) break;
    out.push(next);
  }
  return out;
}

/** The string nodes of a state object, outside its child states. */
export function ownStrings(state: Node): Node[] {
  const out: Node[] = [];
  const walk = (node: Node) => {
    if (node.type === "string") out.push(node);
    for (const child of node.children ?? []) {
      // A property `states` of this state: its children are other states.
      if (
        node.type === "property" &&
        node.parent === state &&
        node.children?.[0]?.value === "states" &&
        child === node.children[1]
      )
        continue;
      walk(child);
    }
  };
  walk(state);
  return out;
}
