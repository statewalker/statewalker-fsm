// The frame of a chart (the state chart, the flame chart): a bordered, scrolling card surface.
// The chart inside keeps its own SVG drawing.
import { cn } from "@statewalker/ui.view.shadcn";
import type * as React from "react";

export function ChartFrame({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-frame"
      className={cn("max-w-full overflow-auto rounded-lg border bg-card p-2", className)}
      {...props}
    />
  );
}
