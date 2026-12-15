// The Run tree: the run's instances from its root, the children one spawning state spawned of one
// process collapsed into a group ("Leaf ×120: 97 done, 20 running, 3 failed") that expands a page
// of members at a time; an instance picks it (the Debug session's picked state).

import {
  DEBUGGER_ACTIONS,
  type RunTreeGroup,
  type RunTreeNode,
} from "@statewalker/fsm-process.core";
import { Button } from "@statewalker/ui.view.shadcn";
import { ChevronDownIcon, ChevronRightIcon, ChevronsDownIcon } from "lucide-react";
import { StatusBadge } from "../ui/status-badge.tsx";
import type { ComponentProps } from "../view-renderer/index.ts";
import { act, PanelEmpty, PanelShell, usePanelModel } from "./common.tsx";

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
    <li data-instance={node.instance} className="flex flex-col gap-1">
      <Button
        type="button"
        size="sm"
        variant={picked === node.instance ? "secondary" : "ghost"}
        aria-pressed={picked === node.instance}
        className="h-auto min-h-8 justify-start py-1 text-left whitespace-normal"
        onClick={() => void act(p, A.pick, { instance: node.instance })}
      >
        <span className="font-mono">{node.instance}</span>
        <span>{node.process}</span>
        <StatusBadge status={node.status} />
        <span className="text-muted-foreground">{node.path.slice(1).join(" / ")}</span>
      </Button>
      {node.groups.length ? (
        <ul className="flex flex-col gap-1 border-l pl-3">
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
    <li data-group={group.key} className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2 px-3 py-1">
        <span className="font-medium">{group.label}</span>
        <span className="text-muted-foreground">in {group.state}</span>
        <Button
          type="button"
          size="xs"
          variant="outline"
          aria-expanded={open}
          onClick={() => void act(p, open ? A.collapse : A.expand, { group: group.key })}
        >
          {open ? (
            <ChevronDownIcon data-icon="inline-start" />
          ) : (
            <ChevronRightIcon data-icon="inline-start" />
          )}
          {open ? "Collapse" : "Expand"}
        </Button>
      </div>
      {open ? (
        <ul className="flex flex-col gap-1 border-l pl-3">
          {(group.members ?? []).map((m) => (
            <Node key={m.instance} node={m} p={p} picked={picked} />
          ))}
          {group.next ? (
            <li>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => void act(p, A.expand, { group: group.key, after: group.next })}
              >
                <ChevronsDownIcon data-icon="inline-start" />
                Next members
              </Button>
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
        <ul className="flex flex-col gap-1">
          <Node node={tree} p={p} picked={context.picked?.instance} />
        </ul>
      ) : (
        <PanelEmpty>
          {context.mode === "definition" ? `${context.process ?? ""}: no run yet` : "No run."}
        </PanelEmpty>
      )}
    </PanelShell>
  );
}
