// PROTOTYPE - throwaway. The small JSON Schema subset a Field is typed by, and its check.

export interface FieldSchema {
  type?: "string" | "number" | "integer" | "boolean" | "object" | "array" | "null";
  title?: string;
  description?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  /** Object fields that must be present (for `type: "object"`). */
  required?: readonly string[];
  properties?: Record<string, FieldSchema>;
  /** A value may also be null (e.g. a map's picked point before anything is picked). */
  nullable?: boolean;
  /** Convention: how concurrent writes merge. Only last-writer-wins exists here. */
  "x-merge"?: "lww";
  /** Convention: a value changing continuously (pan/zoom), for renderers' throttling. */
  "x-continuous"?: boolean;
  /** Convention: a renderer hint ("textarea", "map-view", ...). */
  "x-widget"?: string;
}

function typeOf(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (typeof v === "number" && Number.isInteger(v)) return "integer";
  return typeof v;
}

/** The first problem with `value`, or undefined. Emptiness is not a problem here: a form decides
 * what is required when it is submitted. */
export function checkValue(schema: FieldSchema, value: unknown, path = ""): string | undefined {
  if (value === undefined || value === "") return undefined;
  if (value === null)
    return schema.nullable || schema.type === "null" ? undefined : `${path}is empty`;
  const t = typeOf(value);
  const want = schema.type;
  if (want && !(t === want || (want === "number" && t === "integer"))) {
    return `${path}must be ${want === "integer" || want === "number" ? "a number" : `a ${want}`}`;
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum)
      return `${path}must be ≥ ${schema.minimum}`;
    if (schema.maximum !== undefined && value > schema.maximum)
      return `${path}must be ≤ ${schema.maximum}`;
  }
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength)
      return `${path}is too short`;
    if (schema.maxLength !== undefined && value.length > schema.maxLength)
      return `${path}is too long`;
  }
  if (t === "object" && schema.properties) {
    const o = value as Record<string, unknown>;
    for (const r of schema.required ?? []) if (!(r in o)) return `${path}${r} is missing`;
    for (const [k, s] of Object.entries(schema.properties)) {
      const e = checkValue(s, o[k], `${path}${k} `);
      if (e) return e;
    }
  }
  return undefined;
}
