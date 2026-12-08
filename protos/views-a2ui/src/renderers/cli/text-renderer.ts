// PROTOTYPE - throwaway. A CLI-style text renderer: the same A2UI surfaces as text, one box per
// surface. DOM-free: it prints in Node (tests) and in a <pre> on the page.

import type { A2uiClient } from "../../client/a2ui-client.ts";
import { type TreeNode, treeOf } from "../../client/surface-tree.ts";

const str = (v: unknown) =>
  v === undefined || v === null ? "" : typeof v === "string" ? v : JSON.stringify(v);

/** Markdown-lite: `## Title` → `▌ Title`, `**bold**` → `bold`. */
const md = (text: string) =>
  text
    .split("\n")
    .map((l) => l.replace(/^#{1,6}\s+(.*)$/, "▌ $1").replace(/\*\*(.*?)\*\*/g, "$1"))
    .join("\n");

const num = (v: unknown) => (typeof v === "number" ? Number(v.toFixed(4)) : v);

interface Check {
  condition?: { "@call"?: string; args?: Record<string, unknown> };
}

export function describeChecks(node: TreeNode) {
  const checks = (node.props.checks as Check[] | undefined) ?? [];
  const calls = checks.map((c) => c.condition ?? {});
  const numeric = calls.find((c) => c["@call"] === "numeric")?.args ?? {};
  return {
    required: calls.some((c) => c["@call"] === "required"),
    min: numeric.min as number | undefined,
    max: numeric.max as number | undefined,
  };
}

function lines(node: TreeNode, client: A2uiClient, surfaceId: string): string[] {
  const p = node.props;
  switch (node.type) {
    case "Card":
    case "Column":
      return node.children.flatMap((c) => lines(c, client, surfaceId));
    case "Row":
      return [
        node.children
          .map((c) => lines(c, client, surfaceId).join(" "))
          .filter(Boolean)
          .join("   "),
      ];
    case "Text": {
      const t = md(str(p.text));
      if (!t) return [];
      return node.hints.tone === "error" ? [`! ${t}`] : t.split("\n");
    }
    case "TextField": {
      const { required, min, max } = describeChecks(node);
      const range = min !== undefined || max !== undefined ? ` (${min}..${max})` : "";
      const path = node.paths.value;
      const pending = path && client.hasPending(surfaceId, path) ? " ~" : "";
      const value = str(p.value);
      const errors = (p.validationErrors as string[] | undefined) ?? [];
      const err = value !== "" && errors.length ? `  ⚠ ${errors[0]}` : "";
      return [`${str(p.label)}${required ? "*" : ""}${range}: [${value}]${pending}${err}`];
    }
    case "Button": {
      const label = node.children.flatMap((c) => lines(c, client, surfaceId)).join(" ");
      return [p.variant === "primary" ? `[▶ ${label}]` : `[ ${label} ]`];
    }
    case "Map": {
      const view = p.view as { center?: { lat: number; lng: number }; zoom?: number } | undefined;
      const picked = p.picked as { lat: number; lng: number } | null | undefined;
      const markers = (p.markers as Array<{ label: string }> | undefined) ?? [];
      const at = view?.center
        ? `${num(view.center.lat)}, ${num(view.center.lng)} z${view.zoom}`
        : "?";
      const pick = picked ? `${num(picked.lat)}, ${num(picked.lng)}` : "none";
      return [
        `(map) view ${at}`,
        `      picked ${pick} · markers ${markers.map((m) => m.label).join(", ")}`,
      ];
    }
    default:
      return [`<${node.type}>`];
  }
}

/** One surface as text. */
export function surfaceText(client: A2uiClient, surfaceId: string): string {
  const surface = client.surface(surfaceId);
  if (!surface) return "";
  const root = treeOf(surface);
  const body = root ? lines(root, client, surfaceId) : ["(empty)"];
  return [`┌─ ${surfaceId}`, ...body.map((l) => `│ ${l}`), "└─"].join("\n");
}

/** Every surface the client shows, as text. */
export function clientText(client: A2uiClient): string {
  return client
    .surfaceIds()
    .map((id) => surfaceText(client, id))
    .join("\n");
}
