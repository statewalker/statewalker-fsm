// shadcn/ui's RadioGroupItem (new-york, Tailwind v4), copied over a native <input type="radio">:
// the kit (@statewalker/ui.view.shadcn) has no radio group, and a native input keeps form data,
// its name group and the role.
import { cn } from "@statewalker/ui.view.shadcn";
import type * as React from "react";

export function Radio({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <span data-slot="radio-group-item" className="relative inline-flex size-4 shrink-0">
      <input
        type="radio"
        className={cn(
          "peer aspect-square size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-input bg-transparent text-primary shadow-xs transition-shadow outline-none dark:bg-input/30",
          "checked:border-primary",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 m-auto hidden size-2 rounded-full bg-primary peer-checked:block"
      />
    </span>
  );
}
