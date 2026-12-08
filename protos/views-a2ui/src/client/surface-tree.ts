// PROTOTYPE - throwaway. A resolved surface as a plain tree (web_core's NodeResolver underneath):
// what the text renderer prints and what the agent reads. Bound props come resolved, with the
// path of each writable binding kept, and a Button's action as a function to call.

import {
  type A2uiMetadata,
  type ComponentNode,
  isComponentNode,
  isWritable,
  NodeResolver,
  peekValue,
  ResolvedBinding,
  type SurfaceModel,
} from "@a2ui/web_core";
import { PROFILE } from "../views/index.ts";

export interface TreeNode {
  id: string;
  type: string;
  state: string;
  /** Props with bindings resolved to their values (children and child left out). */
  props: Record<string, unknown>;
  /** prop → the data path a writable binding points at. */
  paths: Record<string, string>;
  /** metadata.extensions.sw_views of the component, if any. */
  hints: Record<string, unknown>;
  action?: () => Promise<void>;
  children: TreeNode[];
}

function toTree(node: ComponentNode): TreeNode {
  const raw = peekValue(node.props) as Record<string, unknown>;
  const props: Record<string, unknown> = {};
  const paths: Record<string, string> = {};
  const children: TreeNode[] = [];
  let action: TreeNode["action"];
  for (const [k, v] of Object.entries(raw)) {
    if (isComponentNode(v)) children.push(toTree(v));
    else if (Array.isArray(v) && v.some(isComponentNode)) {
      for (const c of v) if (isComponentNode(c)) children.push(toTree(c));
    } else if (v instanceof ResolvedBinding) {
      props[k] = v.value;
      if (isWritable(v)) paths[k] = v.path;
    } else if (typeof v === "function") {
      if (k === "action") action = async () => v();
    } else props[k] = v;
  }
  const meta = peekValue(node.metadata) as A2uiMetadata | undefined;
  const hints = (meta?.extensions?.[PROFILE] as Record<string, unknown>) ?? {};
  return {
    id: node.componentId,
    type: node.type,
    state: node.state,
    props,
    paths,
    hints,
    action,
    children,
  };
}

/** Resolves a surface, hands its tree to `fn` (actions stay callable inside it), then disposes. */
export async function withTree<T>(
  surface: SurfaceModel,
  fn: (root: TreeNode | undefined) => T | Promise<T>,
): Promise<T> {
  const resolver = new NodeResolver(surface, surface.catalog);
  try {
    const root = peekValue(resolver.rootNode);
    return await fn(root ? toTree(root) : undefined);
  } finally {
    resolver.dispose();
  }
}

/** The same, synchronously (no actions run). */
export function treeOf(surface: SurfaceModel): TreeNode | undefined {
  const resolver = new NodeResolver(surface, surface.catalog);
  try {
    const root = peekValue(resolver.rootNode);
    return root ? toTree(root) : undefined;
  } finally {
    resolver.dispose();
  }
}

export function* walk(node: TreeNode | undefined): Generator<TreeNode> {
  if (!node) return;
  yield node;
  for (const c of node.children) yield* walk(c);
}
