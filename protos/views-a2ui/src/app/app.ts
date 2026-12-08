// PROTOTYPE - throwaway. The scripted app core: publishes a map and a form (and an operator note
// some subscribers may not see), keeps the form's lat/lng and the map's picked point in sync,
// validates on submit, then replaces the form by a result (whose "New" brings a form back).
// Behaviour is bound by type, so it survives a restore. It knows view objects, never A2UI.

import { DEFAULT_VIEW, Form, type LatLng, MapView, Note, Result } from "../view-types/index.ts";
import type { AccessPolicy, HubEvent, ViewHub } from "../views/index.ts";

export const MAP_ID = "map";
export const NOTE_ID = "ops-note";
const SYNC = "sync";

const asNumber = (v: unknown): number | undefined => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return undefined;
};

const round = (v: number) => Math.round(v * 10000) / 10000;

/** Who sees and writes what: the operator note only for `ops-*` subscribers; agents may not move
 * the shared map's view. */
export const accessPolicy: AccessPolicy = {
  canSee: (by, object) => object.id !== NOTE_ID || by.startsWith("ops"),
  canWrite: (by, object, member) =>
    !(by.startsWith("agent") && object.type === "MapView" && member.field === "view"),
};

export function currentForm(hub: ViewHub): Form | undefined {
  return hub.list().find((o) => o.type === "Form") as Form | undefined;
}

/** The problems of a form's values, or none. */
export function formProblems(form: Form): string[] {
  const problems: string[] = [];
  const name = String(form.value("name") ?? "").trim();
  if (!name) problems.push("name is required");
  const lat = asNumber(form.value("lat"));
  const lng = asNumber(form.value("lng"));
  if (lat === undefined) problems.push("lat is required (pick a point)");
  else if (lat < -90 || lat > 90) problems.push("lat must be within ±90");
  if (lng === undefined) problems.push("lng is required (pick a point)");
  else if (lng < -180 || lng > 180) problems.push("lng must be within ±180");
  return problems;
}

export function startApp(hub: ViewHub): () => void {
  const offs: Array<() => void> = [];
  hub.access = accessPolicy;
  if (!hub.get(MAP_ID)) hub.publish(new MapView(MAP_ID));
  if (!hub.list().some((o) => o.type === "Form" || o.type === "Result")) {
    hub.publish(new Form(`form-${hub.seq + 1}`));
  }
  if (!hub.get(NOTE_ID)) {
    hub.publish(new Note(NOTE_ID, "Operator note", "Only ops-* subscribers receive this."));
  }

  offs.push(
    hub.handle("Form", "submit", ({ object, by }) => {
      const form = object as Form;
      const problems = formProblems(form);
      if (problems.length) return { refusal: "invalid", detail: problems.join("; ") };
      const result = new Result(`result-${hub.seq + 1}`);
      result.data = {
        name: String(form.value("name")).trim(),
        description: String(form.value("description") ?? ""),
        lat: asNumber(form.value("lat")),
        lng: asNumber(form.value("lng")),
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
    hub.handle("Result", "new", ({ object }) => {
      hub.remove(object.id);
      hub.write({ id: MAP_ID, field: "picked", value: null, by: "app", via: SYNC });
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
        const p = e.value as LatLng | null;
        const lat = p ? round(p.lat) : "";
        const lng = p ? round(p.lng) : "";
        if (form.value("lat") !== lat)
          hub.write({ id: form.id, field: "lat", value: lat, by: e.by, via: SYNC });
        if (form.value("lng") !== lng)
          hub.write({ id: form.id, field: "lng", value: lng, by: e.by, via: SYNC });
      } else if (form && e.id === form.id && (e.field === "lat" || e.field === "lng")) {
        const lat = asNumber(form.value("lat"));
        const lng = asNumber(form.value("lng"));
        if (lat === undefined || lng === undefined) return;
        if (form.fields.lat.error || form.fields.lng.error) return;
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
