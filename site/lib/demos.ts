// The visuals of the ported demos: a light bulb and a traffic light the machines switch, the
// multi-layer schema with its highlights, and a download link for text the page made.

const SVG_NS = "http://www.w3.org/2000/svg";

/** A light bulb drawn in SVG (Lucide's "lightbulb"), lit or not. */
export function lightBulbView(label = "Light bulb"): {
  element: HTMLElement;
  set(on: boolean): void;
} {
  const element = document.createElement("div");
  element.className = "fsm-bulb";
  element.setAttribute("role", "img");
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const d of [
    "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5",
    "M9 18h6",
    "M10 22h4",
  ]) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  element.append(svg);
  const set = (on: boolean) => {
    element.classList.toggle("fsm-bulb-on", on);
    element.setAttribute("aria-label", `${label}: ${on ? "on" : "off"}`);
  };
  set(false);
  return { element, set };
}

/** Three lamps; `set(color)` lights the one named Red, Yellow or Green. */
export function trafficLightView(label = "Traffic light"): {
  element: HTMLElement;
  set(color: string): void;
} {
  const element = document.createElement("div");
  element.className = "fsm-traffic-light";
  element.setAttribute("role", "img");
  for (const color of ["red", "yellow", "green"]) {
    const lamp = document.createElement("span");
    lamp.className = `fsm-lamp fsm-lamp-${color}`;
    element.append(lamp);
  }
  const set = (color: string) => {
    element.dataset.state = color;
    element.setAttribute("aria-label", `${label}: ${color}`);
  };
  set("");
  return { element, set };
}

/** A link that downloads `text` as `name` (a Blob URL, released when `invalidation` resolves). */
export function downloadLink(
  text: string,
  name: string,
  label: string,
  { type = "text/plain", invalidation }: { type?: string; invalidation?: Promise<void> } = {},
): HTMLAnchorElement {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.textContent = label;
  invalidation?.then(() => URL.revokeObjectURL(url));
  return link;
}

export const SCHEMA_LAYERS = ["doc", "ui-proto", "ui-design", "code", "comp"] as const;
export const SCHEMA_STATES = ["Dashboard", "Edit", "Login", "Unknown"] as const;

export interface LayeredSchema {
  svg: SVGSVGElement;
  /** Colors the groups of the given states in the given layers (all of them by default). */
  setStatesColor(options: {
    color: string;
    state?: string;
    states?: readonly string[];
    layer?: string;
    layers?: readonly string[];
  }): void;
}

/**
 * The multi-layer schema (an Inkscape drawing whose groups are named `<layer>-<n>`, n the
 * state's number), ready to highlight: every group draws in `currentColor`, so a group's color
 * is its CSS `color`.
 */
export async function loadLayeredSchema(url: string): Promise<LayeredSchema> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const doc = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
  const svg = document.importNode(doc.documentElement, true) as unknown as SVGSVGElement;
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute("width", "100%");
  svg.setAttribute("aria-hidden", "true");

  const stateIds: Record<string, string> = {
    "1": "Dashboard",
    "2": "Edit",
    "3": "Login",
    "4": "Unknown",
  };
  const index: Record<string, Record<string, SVGGElement>> = {};
  const groups = [...svg.querySelectorAll<SVGGElement>("g[id]")];
  for (const layer of SCHEMA_LAYERS) {
    index[layer] = {};
    for (const group of groups) {
      const id = group.getAttribute("id") ?? "";
      if (!id.startsWith(`${layer}-`)) continue;
      const state = stateIds[id.substring(layer.length + 1)];
      if (state) index[layer][state] = group;
    }
  }

  function select({
    state,
    states,
    layer,
    layers,
  }: {
    state?: string;
    states?: readonly string[];
    layer?: string;
    layers?: readonly string[];
  }) {
    const result: SVGGElement[] = [];
    for (const l of layers ?? (layer ? [layer] : Object.keys(index))) {
      const byState = index[l] ?? {};
      for (const s of states ?? (state ? [state] : Object.keys(byState))) {
        const group = byState[s];
        if (group) result.push(group);
      }
    }
    return result;
  }

  for (const group of select({})) {
    for (const path of group.querySelectorAll("path")) {
      path.setAttribute("stroke", "currentColor");
      const fill = path.getAttribute("fill");
      if (fill === "#000000" || fill === "#999999" || fill === "#d9d9d9") {
        path.setAttribute("fill", "currentColor");
      }
    }
  }

  return {
    svg,
    setStatesColor({ color, ...which }) {
      for (const group of select(which)) group.style.color = color;
    },
  };
}
