// PROTOTYPE - throwaway. The scripted app core: publishes a map and a form, keeps the form's
// lat/lng and the map's picked point in sync, validates on submit, then replaces the form by a
// result (whose "New" brings a form back). Behaviour is bound by type, so it survives a restore.

import type { HubEvent, ViewHub } from "../views/index.ts";
import { DEFAULT_VIEW, Form, type LatLng, MapView, Result } from "./types.ts";

export const MAP_ID = "map";
const SYNC = "sync";

const asNumber = (v: unknown): number | undefined => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return undefined;
};

const round = (v: number) => Math.round(v * 10000) / 10000;

export function currentForm(hub: ViewHub): Form | undefined {
  return hub.list().find((o) => o.type === "Form") as Form | undefined;
}

/** The problems of a form's values, or none. */
export function formProblems(form: Form): string[] {
  const problems: string[] = [];
  const name = String(form.fields.name.value ?? "").trim();
  if (!name) problems.push("name is required");
  const lat = asNumber(form.fields.lat.value);
  const lng = asNumber(form.fields.lng.value);
  if (lat === undefined) problems.push("lat is required (pick a point)");
  else if (lat < -90 || lat > 90) problems.push("lat must be within ±90");
  if (lng === undefined) problems.push("lng is required (pick a point)");
  else if (lng < -180 || lng > 180) problems.push("lng must be within ±180");
  return problems;
}

export function startApp(hub: ViewHub): () => void {
  const offs: Array<() => void> = [];
  if (!hub.get(MAP_ID)) hub.publish(new MapView(MAP_ID));
  if (!hub.list().some((o) => o.type === "Form" || o.type === "Result")) {
    hub.publish(new Form(`form-${hub.seq + 1}`));
  }

  offs.push(
    hub.handle("Form", "submit", ({ object, by }) => {
      const form = object as Form;
      const problems = formProblems(form);
      if (problems.length) return { refusal: "invalid", detail: problems.join("; ") };
      const result = new Result(`result-${hub.seq + 1}`);
      result.data = {
        name: String(form.fields.name.value).trim(),
        description: String(form.fields.description.value ?? ""),
        lat: asNumber(form.fields.lat.value),
        lng: asNumber(form.fields.lng.value),
        submittedBy: by,
      };
      hub.remove(form.id);
      hub.publish(result);
      return undefined;
    }),
    hub.handle("Form", "reset", ({ by }) => {
      hub.write({ id: MAP_ID, field: "view", value: DEFAULT_VIEW, by, via: SYNC });
      return undefined;
    }),
    hub.handle("Result", "new", ({ object, by }) => {
      hub.remove(object.id);
      hub.write({ id: MAP_ID, field: "picked", value: null, by, via: SYNC });
      hub.publish(new Form(`form-${hub.seq + 1}`));
      return undefined;
    }),
  );

  // picked ⇄ lat/lng. Derived writes are tagged `via: "sync"` and keep the original writer, so
  // they are not synced back, and a submit is stale only if someone else picked meanwhile.
  offs.push(
    hub.subscribe((e: HubEvent) => {
      if (e.kind !== "field" || e.via === SYNC) return;
      const form = currentForm(hub);
      if (e.id === MAP_ID && e.field === "picked" && form) {
        const p = e.value.value as LatLng | null;
        const lat = p ? round(p.lat) : "";
        const lng = p ? round(p.lng) : "";
        if (form.fields.lat.value !== lat)
          hub.write({ id: form.id, field: "lat", value: lat, by: e.by, via: SYNC });
        if (form.fields.lng.value !== lng)
          hub.write({ id: form.id, field: "lng", value: lng, by: e.by, via: SYNC });
      } else if (form && e.id === form.id && (e.field === "lat" || e.field === "lng")) {
        const lat = asNumber(form.fields.lat.value);
        const lng = asNumber(form.fields.lng.value);
        if (
          lat === undefined ||
          lng === undefined ||
          form.fields.lat.error ||
          form.fields.lng.error
        )
          return;
        const map = hub.get(MAP_ID) as MapView | undefined;
        const picked = map?.picked;
        if (picked && picked.lat === lat && picked.lng === lng) return;
        hub.write({ id: MAP_ID, field: "picked", value: { lat, lng }, by: e.by, via: SYNC });
      }
    }),
  );
  return () => {
    for (const off of offs) off();
  };
}
