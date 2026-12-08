// PROTOTYPE - throwaway (adapted from protos/views-map). The Leaflet side of the A2UI `Map`
// component: Leaflet events → a DOM-free ContinuousBinding (gestures, throttling, echo
// suppression) the caller builds, a local "Follow shared view" toggle, the picked point, markers.

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { ContinuousBinding } from "../client/index.ts";
import type { LatLng, MapViewState, Marker } from "../view-types/index.ts";
import { gridTiles } from "./tiles.ts";

export interface MapWidgetOptions {
  /** Builds the binding: `apply` moves the map (a remote value), the binding writes. */
  createBinding(apply: (view: MapViewState) => void): {
    binding: ContinuousBinding<MapViewState>;
    dispose(): void;
  };
  onPick(point: LatLng): void;
}

export interface MapWidget {
  setPicked(point: LatLng | null | undefined): void;
  setMarkers(markers: Marker[] | undefined): void;
  setFollow(follow: boolean): void;
  /** A short notice over the map (a refusal), cleared after a few seconds. */
  notice(text: string): void;
  readonly binding: ContinuousBinding<MapViewState>;
  destroy(): void;
}

export const nearView = (a: MapViewState, b: MapViewState) =>
  a.zoom === b.zoom &&
  Math.abs(a.center.lat - b.center.lat) < 1e-6 &&
  Math.abs(a.center.lng - b.center.lng) < 1e-6;

export function createMapWidget(el: HTMLElement, options: MapWidgetOptions): MapWidget {
  const map = L.map(el, { inertia: false, attributionControl: false, zoomSnap: 1 });
  map.setView([48.85, 2.35], 5, { animate: false });
  gridTiles().addTo(map);
  const markers = L.layerGroup().addTo(map);
  const picked = L.layerGroup().addTo(map);
  const read = (): MapViewState => {
    const c = map.getCenter();
    return { center: { lat: c.lat, lng: c.lng }, zoom: map.getZoom() };
  };

  const status = new L.Control({ position: "bottomleft" });
  const box = L.DomUtil.create("div", "follow");
  const check = L.DomUtil.create("input", "", box) as HTMLInputElement;
  check.type = "checkbox";
  check.checked = true;
  const text = L.DomUtil.create("span", "", box);
  L.DomEvent.disableClickPropagation(box);
  status.onAdd = () => box;
  status.addTo(map);

  const toast = new L.Control({ position: "topright" });
  const toastBox = L.DomUtil.create("div", "map-notice");
  toastBox.style.display = "none";
  toast.onAdd = () => toastBox;
  toast.addTo(map);
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const bound = options.createBinding((v) =>
    map.setView([v.center.lat, v.center.lng], v.zoom, { animate: false }),
  );
  const binding = bound.binding;
  const showStatus = () => {
    const v = read();
    const where = `${v.center.lat.toFixed(2)}, ${v.center.lng.toFixed(2)} z${v.zoom}`;
    text.textContent = binding.follow
      ? ` follow shared view · ${where}`
      : ` unlinked: local view · ${where}`;
    box.classList.toggle("unlinked", !binding.follow);
  };
  check.addEventListener("change", () => {
    binding.setFollow(check.checked);
    showStatus();
  });
  map.on("movestart", () => binding.begin());
  map.on("move", () => binding.move(read()));
  map.on("moveend", () => {
    binding.end(read());
    showStatus();
  });
  map.on("click", (e: L.LeafletMouseEvent) =>
    options.onPick({ lat: e.latlng.lat, lng: e.latlng.lng }),
  );
  // a resize is not a user's move: nothing written, the view put back
  const resize = new ResizeObserver(() =>
    binding.quiet(() => {
      map.invalidateSize({ pan: false });
      const v = (binding.follow ? binding.shared : binding.local) ?? binding.local;
      if (v) map.setView([v.center.lat, v.center.lng], v.zoom, { animate: false });
    }),
  );
  resize.observe(el);
  showStatus();
  let pickedKey = "";
  let markersKey = "";

  return {
    binding,
    setPicked(point) {
      const key = JSON.stringify(point ?? null);
      if (key === pickedKey) return;
      pickedKey = key;
      picked.clearLayers();
      if (!point || typeof point.lat !== "number") return;
      L.circleMarker([point.lat, point.lng], {
        radius: 9,
        color: "#c0392b",
        weight: 3,
        fillColor: "#f2a93b",
        fillOpacity: 0.9,
      })
        .bindTooltip(`picked ${point.lat.toFixed(3)}, ${point.lng.toFixed(3)}`, {
          permanent: true,
          direction: "right",
        })
        .addTo(picked);
    },
    setMarkers(list) {
      const key = JSON.stringify(list ?? []);
      if (key === markersKey) return;
      markersKey = key;
      markers.clearLayers();
      for (const m of list ?? []) {
        L.circleMarker([m.lat, m.lng], {
          radius: 5,
          color: "#24374d",
          fillColor: "#3a78b5",
          fillOpacity: 1,
        })
          .bindTooltip(m.label, { permanent: true, direction: "top", offset: [0, -4] })
          .addTo(markers);
      }
    },
    setFollow(follow) {
      check.checked = follow;
      binding.setFollow(follow);
      showStatus();
    },
    notice(message) {
      toastBox.textContent = message;
      toastBox.style.display = "";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toastBox.style.display = "none";
      }, 4000);
    },
    destroy() {
      clearTimeout(toastTimer);
      resize.disconnect();
      bound.dispose();
      map.remove();
    },
  };
}
