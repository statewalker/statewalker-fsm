// The kit's Tabs (@statewalker/ui.view.shadcn, Radix) with shadcn's `data-slot` on each part.
import {
  Tabs as KitTabs,
  TabsContent as KitTabsContent,
  TabsList as KitTabsList,
  TabsTrigger as KitTabsTrigger,
} from "@statewalker/ui.view.shadcn";
import type * as React from "react";

export function Tabs(props: React.ComponentProps<typeof KitTabs>) {
  return <KitTabs data-slot="tabs" {...props} />;
}

export function TabsList(props: React.ComponentProps<typeof KitTabsList>) {
  return <KitTabsList data-slot="tabs-list" {...props} />;
}

export function TabsTrigger(props: React.ComponentProps<typeof KitTabsTrigger>) {
  return <KitTabsTrigger data-slot="tabs-trigger" {...props} />;
}

export function TabsContent(props: React.ComponentProps<typeof KitTabsContent>) {
  return <KitTabsContent data-slot="tabs-content" {...props} />;
}
