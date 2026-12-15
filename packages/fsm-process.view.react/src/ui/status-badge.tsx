// A run's or an instance's status as a Badge variant: failures destructive, the live ones filled,
// the completed ones secondary, the rest outlined.
import type * as React from "react";
import { Badge } from "./badge.tsx";

type Variant = "default" | "secondary" | "destructive" | "outline";

const variantOf = (status: string): Variant =>
  status === "failed" || status === "terminated"
    ? "destructive"
    : status === "running" || status === "paused"
      ? "default"
      : status === "completed"
        ? "secondary"
        : "outline";

export function StatusBadge({
  status,
  ...props
}: { status: string } & Omit<React.ComponentProps<typeof Badge>, "variant" | "children">) {
  return (
    <Badge variant={variantOf(status)} data-status={status} {...props}>
      {status}
    </Badge>
  );
}
