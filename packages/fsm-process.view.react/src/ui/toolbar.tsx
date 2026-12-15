// A toolbar: a row of the shared Buttons and Badges, grouped by separators that hide where the row
// wraps (below 768 px). shadcn has none; the kit (@statewalker/ui.view.shadcn) neither.
import { cn, Separator } from "@statewalker/ui.view.shadcn";
import type * as React from "react";

export function Toolbar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="toolbar"
      data-slot="toolbar"
      className={cn("flex flex-wrap items-center gap-2", className)}
      {...props}
    />
  );
}

export function ToolbarSeparator({ className }: { className?: string }) {
  return (
    <Separator
      orientation="vertical"
      data-slot="toolbar-separator"
      className={cn("mx-1 h-6 max-md:hidden", className)}
    />
  );
}
