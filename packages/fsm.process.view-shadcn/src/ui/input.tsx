// The kit's Input and Textarea (@statewalker/ui.view.shadcn) with shadcn's `data-slot`, which the
// kit's copies lack: every control of the views carries the slot of its shared component.
import { Input as KitInput, Textarea as KitTextarea } from "@statewalker/ui.view.shadcn";
import type * as React from "react";

export function Input(props: React.ComponentProps<typeof KitInput>) {
  return <KitInput data-slot="input" {...props} />;
}

export function Textarea(props: React.ComponentProps<typeof KitTextarea>) {
  return <KitTextarea data-slot="textarea" {...props} />;
}
