// The `./views` entry: @statewalker/webrun-views-react, the renderer of the view objects'
// surfaces, drawn in the shadcn look. Its basic components and chrome are this package's
// (`createRegistry`), and a list or mirror given no registry draws with them.

import type { ClientStub } from "@statewalker/webrun-views";
import {
  ViewsSurfaces as BaseViewsSurfaces,
  useSurfaceMirror as baseUseSurfaceMirror,
  type SurfaceMirror,
  type SurfacesOptions,
  type ViewsSurfacesProps,
} from "@statewalker/webrun-views-react";
import { createElement } from "react";
import { createRegistry } from "./components.tsx";

export * from "@statewalker/webrun-views-react";
export { shadcnChrome } from "./chrome.tsx";
export { basicComponents, CardChrome, createRegistry, PanelSurfaces } from "./components.tsx";

/** The registry of a list or mirror given none (one: a mirror reads its registry once). */
const shadcnRegistry = createRegistry();

/** Every surface of a client stub (or of a given mirror), in the shadcn look unless a registry
 * is given (see webrun-views-react's `ViewsSurfaces`). */
export function ViewsSurfaces(props: ViewsSurfacesProps) {
  if (props.mirror || props.registry) return createElement(BaseViewsSurfaces, props);
  return createElement(BaseViewsSurfaces, { ...props, registry: shadcnRegistry });
}

/** A mirror of a client stub's surfaces for a component's lifetime, in the shadcn look unless a
 * registry is given (see webrun-views-react's `useSurfaceMirror`). */
export function useSurfaceMirror(
  client: ClientStub,
  options: SurfacesOptions = {},
): SurfaceMirror | undefined {
  return baseUseSurfaceMirror(client, { ...options, registry: options.registry ?? shadcnRegistry });
}
