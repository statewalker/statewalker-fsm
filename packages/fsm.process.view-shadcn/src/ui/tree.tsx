// A tree: nested lists of items, each level indented with a guide line. Its rows hold the shared
// Buttons and Badges. shadcn has none; the kit (@statewalker/ui.view.shadcn) neither.
import { cn } from "@statewalker/ui.view.shadcn";
import type * as React from "react";

export function Tree({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="tree" className={cn("flex flex-col gap-1", className)} {...props} />;
}

export function TreeItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="tree-item" className={cn("flex flex-col gap-1", className)} {...props} />;
}

export function TreeGroup({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="tree-group"
      className={cn("flex flex-col gap-1 border-l pl-3", className)}
      {...props}
    />
  );
}
