// shadcn/ui's spinner (new-york, Radix), added with `shadcn add spinner`: the kit
// (@statewalker/ui.view.shadcn) has none. Imports point at the kit (cn, Label, Separator).
import { cn } from "@statewalker/ui.view.shadcn";
import { Loader2Icon } from "lucide-react";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <Loader2Icon
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}

export { Spinner };
