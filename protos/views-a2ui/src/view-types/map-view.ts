// PROTOTYPE - throwaway. A shared map: its view (center and zoom, one continuous field written
// atomically), the picked point (versioned: of two concurrent picks the first wins), markers.

import { bind, defineViewType, ui, ViewObject } from "../views/index.ts";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface MapViewState {
  center: LatLng;
  zoom: number;
}

export interface Marker extends LatLng {
  label: string;
}

const latLngSchema = {
  type: "object",
  required: ["lat", "lng"],
  properties: {
    lat: { type: "number", minimum: -90, maximum: 90 },
    lng: { type: "number", minimum: -180, maximum: 180 },
  },
} as const;

export const DEFAULT_VIEW: MapViewState = { center: { lat: 47.5, lng: 8 }, zoom: 4 };

export class MapView extends ViewObject {
  override type = "MapView";

  constructor(id: string) {
    super(id);
    this.title = "Map";
    this.addField(
      "view",
      {
        title: "View",
        type: "object",
        required: ["center", "zoom"],
        properties: { center: latLngSchema, zoom: { type: "number", minimum: 0, maximum: 19 } },
      },
      DEFAULT_VIEW,
      "continuous",
    );
    this.addField(
      "picked",
      { title: "Picked point", ...latLngSchema, nullable: true },
      null,
      "versioned",
    );
    this.data = {
      markers: [
        { lat: 48.8566, lng: 2.3522, label: "Paris" },
        { lat: 52.52, lng: 13.405, label: "Berlin" },
        { lat: 41.9028, lng: 12.4964, label: "Rome" },
      ] satisfies Marker[],
    };
  }

  get view(): MapViewState {
    return this.value("view");
  }

  get picked(): LatLng | null {
    return this.value("picked");
  }
}

/** Its A2UI form: the custom `Map` component (our catalog's) bound to /view, /picked, /markers. */
export const MapViewType = defineViewType<MapView>({
  type: "MapView",
  create: (id) => new MapView(id),
  a2ui: {
    fields: { "/view": "view", "/picked": "picked" },
    data: (map) => ({ markers: map.data.markers }),
    components: (map) => [
      ui.card("root", "body"),
      ui.column("body", ["title", "map"]),
      ui.text("title", `## ${map.title}`),
      {
        id: "map",
        component: "Map",
        view: bind("/view"),
        picked: bind("/picked"),
        markers: bind("/markers"),
      },
    ],
  },
});
