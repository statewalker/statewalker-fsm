// PROTOTYPE - throwaway. React components for the app's object types, working directly on the
// (proxy) objects: they read fields, call `field.set` and `action.run`, and never see A2UI.

import { useEffect, useRef } from "react";
import type { LatLng, MapViewState, Marker } from "../../app/types.ts";
import type { Action, Field, ViewObject } from "../../views/index.ts";
import { createMapWidget } from "../map-widget.ts";
import { useObserved } from "./hooks.ts";

export interface ViewProps {
  object: ViewObject;
}

export function MapViewComponent({ object }: ViewProps) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const widget = createMapWidget(el.current, {
      onView: (v) => object.fields.view.set(v),
      onPick: (p) => object.fields.picked.set(p),
    });
    // every change of the object reaches the widget (deferred or ignored there, by the policy)
    const sync = () => {
      widget.setShared(object.fields.view.value as MapViewState);
      widget.setPicked(object.fields.picked.value as LatLng | null);
      widget.setMarkers(object.data.markers as Marker[]);
    };
    sync();
    const off = object.onUpdate(sync);
    return () => {
      off();
      widget.destroy();
    };
  }, [object]);
  return (
    <div className="card">
      <h3>{object.title}</h3>
      <div className="map" ref={el} />
    </div>
  );
}

/** What an input's text becomes: a number when the field is numeric and the text is one exactly,
 * else the text (a draft may be invalid). */
function parse(field: Field, text: string): unknown {
  const numeric = field.schema.type === "number" || field.schema.type === "integer";
  if (numeric && text.trim() !== "" && String(Number(text)) === text.trim()) return Number(text);
  return text;
}

export function FieldInput({ field }: { field: Field }) {
  useObserved(field);
  const value = field.value === null || field.value === undefined ? "" : String(field.value);
  const onChange = (text: string) => field.set(parse(field, text));
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is the conditional child below
    <label className="field">
      {field.label}
      {field.schema["x-widget"] === "textarea" ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} />
      )}
      {field.error ? <span className="error">{field.error}</span> : null}
    </label>
  );
}

export function ActionButton({ action, secondary }: { action: Action; secondary?: boolean }) {
  useObserved(action);
  return (
    <button
      type="button"
      className={secondary ? "secondary" : undefined}
      disabled={!action.enabled || action.status === "running"}
      onClick={() => action.run()}
    >
      {action.label}
    </button>
  );
}

/** Refusals of this subscriber's own runs (local state of the proxy's actions). */
function Refusals({ object }: ViewProps) {
  const failed = Object.values(object.actions).filter((a) => a.status === "failed");
  return (
    <>
      {failed.map((a) => (
        <div key={a.name} className="refusal">
          {a.label} refused: {a.error}
        </div>
      ))}
    </>
  );
}

export function FormComponent({ object }: ViewProps) {
  useObserved(object);
  const f = object.fields;
  return (
    <div className="card">
      <h3>{object.title}</h3>
      <div className="col">
        <FieldInput field={f.name} />
        <FieldInput field={f.description} />
        <div className="two">
          <FieldInput field={f.lat} />
          <FieldInput field={f.lng} />
        </div>
        <div className="row">
          <ActionButton action={object.actions.submit} />
          <ActionButton action={object.actions.reset} secondary />
        </div>
        <Refusals object={object} />
      </div>
    </div>
  );
}

export function ResultComponent({ object }: ViewProps) {
  useObserved(object);
  const d = object.data;
  return (
    <div className="card result">
      <h3>✓ {object.title}</h3>
      <div className="kv">
        <span className="caption">name</span>
        <b>{String(d.name)}</b>
        <span className="caption">description</span>
        <span>{String(d.description || "—")}</span>
        <span className="caption">point</span>
        <span>
          {String(d.lat)}, {String(d.lng)}
        </span>
        <span className="caption">by</span>
        <span>{String(d.submittedBy)}</span>
      </div>
      <div className="row" style={{ marginTop: 6 }}>
        {Object.values(object.actions).map((a) => (
          <ActionButton key={a.name} action={a} />
        ))}
      </div>
      <Refusals object={object} />
    </div>
  );
}

/** Any object without a component of its own: data, fields, actions. */
export function GenericComponent({ object }: ViewProps) {
  useObserved(object);
  return (
    <div className="card">
      <h3>
        {object.title || object.id} <span className="caption">({object.type})</span>
      </h3>
      <pre className="caption">{JSON.stringify(object.data, null, 1)}</pre>
      <div className="col">
        {Object.values(object.fields).map((field) => (
          <FieldInput key={field.name} field={field} />
        ))}
      </div>
      <div className="row">
        {Object.values(object.actions).map((a) => (
          <ActionButton key={a.name} action={a} />
        ))}
      </div>
      <Refusals object={object} />
    </div>
  );
}
