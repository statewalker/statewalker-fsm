// shadcn/ui's Checkbox (new-york, Tailwind v4), copied over a native <input type="checkbox">: the
// kit (@statewalker/ui.view.shadcn) has none, and a native input keeps form data and the role.
import { cn } from "@statewalker/ui.view.shadcn";
import type * as React from "react";

export function Checkbox({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <span data-slot="checkbox" className="relative inline-flex size-4 shrink-0">
      <input
        type="checkbox"
        className={cn(
          "peer size-4 shrink-0 cursor-pointer appearance-none rounded-[4px] border border-input bg-transparent shadow-xs transition-shadow outline-none dark:bg-input/30",
          "checked:border-primary checked:bg-primary dark:checked:bg-primary",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
          className,
        )}
        {...props}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute inset-0 m-auto hidden size-3.5 text-primary-foreground peer-checked:block"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </span>
  );
}
