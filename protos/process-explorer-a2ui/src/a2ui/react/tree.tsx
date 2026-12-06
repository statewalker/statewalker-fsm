// PROTOTYPE the Tree catalog component: an outline of nodes with an optional status dot,
// breakpoint dot, badges and a trailing button. The backend owns the open state (`toggle`).

import { ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ActionDef } from "../protocol";
import type { TreeNodeSpec } from "../ui";
import { BreakpointDot, ICONS, Tip, ToneBadge } from "./catalog";

type Act = (def: ActionDef | undefined, extra?: Record<string, unknown>) => void;

const STATUS_DOT: Record<string, string> = {
  running: "bg-primary animate-pulse",
  paused: "bg-warn",
  done: "bg-state-done",
  stopped: "bg-muted-foreground",
};

function Row({ node, depth, act }: { node: TreeNodeSpec; depth: number; act: Act }) {
  const Extra = node.extra ? ICONS[node.extra.icon] : undefined;
  const expandable = node.open !== undefined;
  return (
    <li>
      <div
        data-tree-node={node.id}
        className={cn(
          "group flex min-w-0 items-center gap-1.5 rounded-md py-0.5 pr-1 text-[13px] hover:bg-accent",
          node.tone === "selected" && "bg-accent font-medium",
          node.tone === "inspected" && "outline-1 outline-dashed outline-foreground",
          node.tone === "muted" && "opacity-50",
        )}
        style={{ paddingLeft: depth * 12 + 2 }}
      >
        {expandable ? (
          <button
            type="button"
            aria-label="toggle"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => act(node.toggle, { open: node.open })}
          >
            {node.open ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </button>
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        {node.status && (
          <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[node.status])} />
        )}
        {node.breakpoint && (
          <BreakpointDot
            on={node.breakpoint.on}
            hit={node.breakpoint.hit}
            onToggle={() => act(node.breakpoint?.action)}
          />
        )}
        <Tip text={node.tooltip}>
          <button
            type="button"
            disabled={!node.action}
            onClick={() => act(node.action)}
            className={cn(
              "min-w-0 truncate text-left",
              node.tone === "active" && "font-semibold text-primary",
              node.tone === "visited" && "text-foreground",
              !node.tone && !node.status && "text-muted-foreground",
              node.tone === "user" && "text-state-user",
            )}
          >
            {node.label}
          </button>
        </Tip>
        {node.badges?.map((b) => (
          <ToneBadge key={`${b.icon ?? ""}${b.text}`} {...b} />
        ))}
        {node.detail && (
          <span className="ml-auto truncate pl-2 font-mono text-[11px] text-muted-foreground">
            {node.detail}
          </span>
        )}
        {node.extra && Extra && (
          <Tip text={node.extra.tooltip}>
            <Button
              variant="ghost"
              size="icon-xs"
              className={cn(!node.detail && "ml-auto")}
              onClick={() => act(node.extra?.action)}
            >
              <Extra />
            </Button>
          </Tip>
        )}
      </div>
      {node.children && node.children.length > 0 && (
        <ul>
          {node.children.map((c) => (
            <Row key={c.id} node={c} depth={depth + 1} act={act} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function Tree({ nodes, act, empty }: { nodes: TreeNodeSpec[]; act: Act; empty?: string }) {
  if (!nodes.length) return <p className="text-xs text-muted-foreground">{empty ?? "Empty."}</p>;
  return (
    <ul className="min-w-0">
      {nodes.map((n) => (
        <Row key={n.id} node={n} depth={0} act={act} />
      ))}
    </ul>
  );
}
