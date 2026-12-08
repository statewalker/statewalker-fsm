// PROTOTYPE - throwaway. The app's object classes. Shared by the server (the hub's objects) and the
// clients (the stubs' proxies): only `../views` is imported.

import type { Component, Json, Projection, ViewTypes } from "../views/index.ts";
import { ViewObject } from "../views/index.ts";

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

export const DEFAULT_VIEW: MapViewState = { center: { lat: 48.8566, lng: 2.3522 }, zoom: 5 };

/** A shared map: its view (center and zoom, one field written atomically), the picked point,
 * markers to show. */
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
        "x-merge": "lww",
        "x-continuous": true,
        "x-widget": "map-view",
      },
      DEFAULT_VIEW,
    );
    this.addField("picked", { title: "Picked point", ...latLngSchema, nullable: true }, null);
    this.data = {
      markers: [
        { lat: 48.8566, lng: 2.3522, label: "Paris" },
        { lat: 52.52, lng: 13.405, label: "Berlin" },
        { lat: 41.9028, lng: 12.4964, label: "Rome" },
      ] satisfies Marker[],
    };
  }

  get view(): MapViewState {
    return this.fields.view.value as MapViewState;
  }

  get picked(): LatLng | null {
    return this.fields.picked.value as LatLng | null;
  }

  get markers(): Marker[] {
    return (this.data.markers as Marker[]) ?? [];
  }
}

/** A place to describe: drafts users fill, Submit and Reset view. */
export class Form extends ViewObject {
  override type = "Form";

  constructor(id: string) {
    super(id);
    this.title = "Describe a place";
    this.addField("name", { title: "Name", type: "string", maxLength: 60 }, "");
    this.addField(
      "description",
      { title: "Description", type: "string", "x-widget": "textarea" },
      "",
    );
    this.addField("lat", { title: "Latitude", type: "number", minimum: -90, maximum: 90 }, "");
    this.addField("lng", { title: "Longitude", type: "number", minimum: -180, maximum: 180 }, "");
    this.addAction("submit", "Submit");
    this.addAction("reset", "Reset view");
  }
}

/** What was submitted, and "New". */
export class Result extends ViewObject {
  override type = "Result";

  constructor(id: string) {
    super(id);
    this.title = "Submitted";
    this.addAction("new", "New");
  }
}

export const viewTypes: ViewTypes = { MapView, Form, Result };

/** The A2UI projection of a MapView: the custom `Map` component (the others use the default
 * projection). */
export const mapProjection: Projection = (object: Json): Component[] => [
  { id: "root", component: "Card", child: "body" },
  { id: "body", component: "Column", children: ["title", "map"] },
  { id: "title", component: "Text", text: object.title, variant: "h3" },
  {
    id: "map",
    component: "Map",
    view: { path: "/fields/view/value" },
    picked: { path: "/fields/picked/value" },
    markers: { path: "/data/markers" },
  },
];

export const a2uiProjections: Record<string, Projection> = { MapView: mapProjection };
