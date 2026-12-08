// PROTOTYPE - throwaway. The React catalog: Text (Markdown-lite), Card, Column, Row, TextField,
// Button, and the custom Map (Leaflet + the DOM-free continuous binding through the client layer).

import { createElement, Fragment, type ReactNode, useEffect, useId, useRef } from "react";
import { bindSurfaceValue } from "../../client/index.ts";
import type { LatLng, MapViewState, Marker } from "../../view-types/index.ts";
import { actionStatusPath, getPath } from "../../views/index.ts";
import { createMapWidget, type MapWidget, nearView } from "../map-widget.ts";
import {
  A2uiNode,
  type ComponentProps,
  kids,
  type Registry,
  useClientChanges,
} from "./a2ui-react.tsx";

const str = (v: unknown) =>
  v === undefined || v === null ? "" : typeof v === "string" ? v : String(v);

/** Markdown-lite: a `#` heading line, `**bold**`, nothing else (text stays text). */
function markdown(text: string): ReactNode {
  // children passed as arguments, not arrays: a static text needs no keys
  const lines = text.split("\n").map((line) => {
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    const parts = (h ? h[2] : line).split(/\*\*(.*?)\*\*/g);
    const inline = parts.map((p, j) => (j % 2 ? createElement("b", null, p) : p));
    return createElement(h ? "h3" : "div", null, ...inline);
  });
  return createElement(Fragment, null, ...lines);
}

function Text({ props, hints }: ComponentProps) {
  const t = str(props.text);
  if (!t) return null;
  const cls = ["a2-text", str(props.variant), hints.tone === "error" ? "tone-error" : ""];
  return <div className={cls.join(" ")}>{markdown(t)}</div>;
}

function TextField({ props, write, pathOf, client, surfaceId }: ComponentProps) {
  useClientChanges(client, surfaceId);
  const id = useId();
  const variant = props.variant;
  const value = str(props.value);
  const path = pathOf("value");
  const pending = path ? client.hasPending(surfaceId, path) : false;
  const errors = (props.validationErrors as string[] | undefined) ?? [];
  const onText = (t: string) => {
    // a number field writes a number when the text reads back as the same number
    const n = Number(t.trim());
    void write("value", variant === "number" && t.trim() !== "" && String(n) === t.trim() ? n : t);
  };
  const required = ((props.checks as Array<{ condition?: { "@call"?: string } }>) ?? []).some(
    (c) => c.condition?.["@call"] === "required",
  );
  return (
    <label className="field" htmlFor={id}>
      <span>
        {str(props.label)}
        {required ? <i className="req">*</i> : null}
        {pending ? <i className="pending" title="pending write" /> : null}
      </span>
      {variant === "longText" ? (
        <textarea id={id} value={value} onChange={(e) => onText(e.target.value)} />
      ) : (
        <input
          id={id}
          type={variant === "obscured" ? "password" : "text"}
          inputMode={variant === "number" ? "decimal" : undefined}
          value={value}
          className={value !== "" && errors.length ? "invalid" : ""}
          onChange={(e) => onText(e.target.value)}
        />
      )}
      {value !== "" && errors.length ? <span className="error">{errors[0]}</span> : null}
    </label>
  );
}

function Button({ props, node, client, surfaceId }: ComponentProps) {
  useClientChanges(client, surfaceId);
  const surface = client.surface(surfaceId);
  const raw = surface?.componentsModel.get(node.componentId)?.properties as {
    action?: { event?: { name?: string } };
  };
  const event = raw?.action?.event?.name;
  const status = event
    ? (getPath(client.model(surfaceId), actionStatusPath(event)) as { status?: string } | undefined)
    : undefined;
  const busy = status?.status === "running";
  return (
    <button
      type="button"
      className={props.variant === "primary" ? "primary" : "secondary"}
      disabled={busy}
      onClick={() => void (typeof props.action === "function" ? props.action() : undefined)}
    >
      <A2uiNode node={props.child} />
      {busy ? " …" : ""}
    </button>
  );
}

function MapComponent({ props, write, pathOf, client, surfaceId }: ComponentProps) {
  const el = useRef<HTMLDivElement>(null);
  const widget = useRef<MapWidget | undefined>(undefined);
  const viewPath = pathOf("view");
  const writeRef = useRef(write);
  writeRef.current = write;
  useEffect(() => {
    if (!el.current || !viewPath) return;
    const w = createMapWidget(el.current, {
      createBinding: (apply) =>
        bindSurfaceValue<MapViewState>(client, surfaceId, viewPath, {
          apply,
          equals: nearView,
          throttleMs: 50,
        }),
      onPick: (p: LatLng) => {
        const point = { lat: Math.round(p.lat * 1e4) / 1e4, lng: Math.round(p.lng * 1e4) / 1e4 };
        void writeRef.current("picked", point);
      },
    });
    widget.current = w;
    const off = client.onChange((id, change) => {
      if (id !== surfaceId || change !== "refusal") return;
      const r = client.refusals.at(-1);
      if (r) w.notice(`${r.path} refused: ${r.refusal}`);
    });
    return () => {
      off();
      w.destroy();
      widget.current = undefined;
    };
  }, [client, surfaceId, viewPath]);
  useEffect(() => widget.current?.setPicked(props.picked as LatLng | null), [props.picked]);
  useEffect(() => widget.current?.setMarkers(props.markers as Marker[]), [props.markers]);
  return <div className="map" ref={el} />;
}

export const reactCatalog: Registry = {
  Text,
  TextField,
  Button,
  Map: MapComponent,
  Card: ({ props }) => (
    <div className="card">
      <A2uiNode node={props.child} />
    </div>
  ),
  Column: ({ props }) => <div className="col">{kids(props.children)}</div>,
  Row: ({ props }) => <div className="row">{kids(props.children)}</div>,
};
