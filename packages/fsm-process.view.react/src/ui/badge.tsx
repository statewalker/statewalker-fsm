// shadcn/ui's Badge (new-york, Tailwind v4), copied: the kit (@statewalker/ui.view.shadcn) has
// none. The variants are a plain map (the kit keeps class-variance-authority to itself).
import { cn } from "@statewalker/ui.view.shadcn";
import type * as React from "react";

const VARIANTS = {
  default: "border-transparent bg-primary text-primary-foreground",
  secondary: "border-transparent bg-secondary text-secondary-foreground",
  destructive: "border-transparent bg-destructive text-white dark:bg-destructive/60",
  outline: "text-foreground",
} as const;

export type BadgeVariant = keyof typeof VARIANTS;

export function Badge({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"span"> & { variant?: BadgeVariant }) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

/** A run's or an instance's status as a badge: failures stand out, the running ones are filled. */
export function StatusBadge({
  status,
  ...props
}: { status: string } & React.ComponentProps<"span">) {
  const variant: BadgeVariant =
    status === "failed" || status === "terminated"
      ? "destructive"
      : status === "running" || status === "paused"
        ? "default"
        : status === "completed"
          ? "secondary"
          : "outline";
  return (
    <Badge variant={variant} data-status={status} {...props}>
      {status}
    </Badge>
  );
}
