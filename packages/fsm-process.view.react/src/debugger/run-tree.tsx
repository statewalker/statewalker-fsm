// The Run tree: the run's instances from its root, the children one spawning state spawned of one
// process collapsed into a group ("Leaf ×120: 97 done, 20 running, 3 failed") that expands a page
// of members at a time; an instance picks it (the Debug session's picked state).
import {
  DEBUGGER_ACTIONS,
  type RunTreeGroup,
  type RunTreeNode,
} from "@statewalker/fsm-process.core";
import type { ComponentProps } from "@statewalker/shared-views-react";
import { act, PanelShell, usePanelModel } from "./common.tsx";

const A = DEBUGGER_ACTIONS.tree;

function Node({
  node,
  p,
  picked,
}: {
  node: RunTreeNode;
  p: ComponentProps;
  picked: string | undefined;
}) {
  return (
    <li data-instance={node.instance} className="fsm-tree-node">
      <button
        type="button"
        aria-pressed={picked === node.instance}
        className={picked === node.instance ? "fsm-picked" : undefined}
        onClick={() => void act(p, A.pick, { instance: node.instance })}
      >
        <span className="fsm-instance">{node.instance}</span>{" "}
        <span className="fsm-process">{node.process}</span>{" "}
        <span className={`fsm-status fsm-status-${node.status}`}>{node.status}</span>{" "}
        <span className="fsm-path">{node.path.slice(1).join(" / ")}</span>
      </button>
      {node.groups.length ? (
        <ul>
          {node.groups.map((g) => (
            <Group key={g.key} group={g} p={p} picked={picked} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function Group({
  group,
  p,
  picked,
}: {
  group: RunTreeGroup;
  p: ComponentProps;
  picked: string | undefined;
}) {
  const open = group.members !== undefined;
  return (
    <li data-group={group.key} className="fsm-tree-group">
      <span className="fsm-group-label">{group.label}</span>{" "}
      <span className="fsm-group-state">in {group.state}</span>{" "}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => void act(p, open ? A.collapse : A.expand, { group: group.key })}
      >
        {open ? "Collapse" : "Expand"}
      </button>
      {open ? (
        <ul>
          {(group.members ?? []).map((m) => (
            <Node key={m.instance} node={m} p={p} picked={picked} />
          ))}
          {group.next ? (
            <li>
              <button
                type="button"
                onClick={() => void act(p, A.expand, { group: group.key, after: group.next })}
              >
                Next members
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </li>
  );
}

export function RunTree(p: ComponentProps) {
  const { context, tree } = usePanelModel(p, "tree");
  return (
    <PanelShell panel="tree" context={context}>
      {tree ? (
        <ul className="fsm-run-tree">
          <Node node={tree} p={p} picked={context.picked?.instance} />
        </ul>
      ) : (
        <p className="fsm-empty">
          {context.mode === "definition" ? `${context.process ?? ""}: no run yet` : "No run."}
        </p>
      )}
    </PanelShell>
  );
}
