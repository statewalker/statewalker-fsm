// PROTOTYPE - throwaway. The React renderer: object type → component, and a host rendering every
// object a client stub holds.

import type { ComponentType } from "react";
import type { ViewClient } from "../../views/index.ts";
import {
  FormComponent,
  GenericComponent,
  MapViewComponent,
  ResultComponent,
  type ViewProps,
} from "./components.tsx";
import { useObjects } from "./hooks.ts";

export type Registry = Record<string, ComponentType<ViewProps>>;

export const reactRegistry: Registry = {
  MapView: MapViewComponent,
  Form: FormComponent,
  Result: ResultComponent,
};

export function ViewsHost({ client, registry }: { client: ViewClient; registry: Registry }) {
  const objects = useObjects(client);
  if (!objects.length) return <div className="empty">no objects</div>;
  return (
    <>
      {objects.map((o) => {
        const C = registry[o.type] ?? GenericComponent;
        return <C key={o.id} object={o} />;
      })}
    </>
  );
}
