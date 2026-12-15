// The kit's resizable panels (@statewalker/ui.view.shadcn over react-resizable-panels): the split
// pane of the debugger's layout, with shadcn's `data-slot` on each part.
import {
  ResizableHandle as KitResizableHandle,
  ResizablePanel as KitResizablePanel,
  ResizablePanelGroup as KitResizablePanelGroup,
} from "@statewalker/ui.view.shadcn";
import type * as React from "react";

export function ResizablePanelGroup(props: React.ComponentProps<typeof KitResizablePanelGroup>) {
  return <KitResizablePanelGroup data-slot="resizable-panel-group" {...props} />;
}

export function ResizablePanel(props: React.ComponentProps<typeof KitResizablePanel>) {
  return <KitResizablePanel data-slot="resizable-panel" {...props} />;
}

export function ResizableHandle(props: React.ComponentProps<typeof KitResizableHandle>) {
  return <KitResizableHandle data-slot="resizable-handle" {...props} />;
}
