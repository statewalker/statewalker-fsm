// PROTOTYPE - throwaway. The answer schema (the subset Claude structured outputs and MCP
// elicitation share: a flat object of primitives and string enums) and cross-field rules as data.

export interface FieldSchema {
  type: "string" | "number" | "integer" | "boolean";
  title?: string;
  description?: string;
  enum?: string[];
  format?: "uri" | "email" | "date" | "date-time";
  minLength?: number;
  minimum?: number;
}

export interface AnswerSchema {
  type: "object";
  properties: Record<string, FieldSchema>;
  required?: string[];
}

export interface Condition {
  field: string;
  in: unknown[];
}

/** `require` must be filled when `when` holds (if given) and `unless` does not (if given). */
export interface Rule {
  require: string;
  when?: Condition;
  unless?: Condition;
  message?: string;
}

const empty = (v: unknown) => v === undefined || v === null || v === "";

function fieldProblem(name: string, f: FieldSchema, v: unknown): string | undefined {
  const t = f.type === "integer" ? "number" : f.type;
  if (typeof v !== t) return `${name} must be a ${f.type}`;
  if (f.type === "integer" && !Number.isInteger(v)) return `${name} must be an integer`;
  if (f.enum && !f.enum.includes(v as string)) return `${name} must be one of ${f.enum}`;
  if (f.minimum !== undefined && (v as number) < f.minimum) return `${name} too small`;
  if (f.minLength !== undefined && (v as string).length < f.minLength) return `${name} too short`;
  if (f.format === "uri" && !/^[a-z][a-z0-9+.-]*:\S+$/i.test(v as string)) {
    return `${name} must be a URI`;
  }
  return undefined;
}

const holds = (c: Condition, values: Record<string, unknown>) => c.in.includes(values[c.field]);

/** Every problem of `values`, by field name: the schema first, then the rules. */
export function formErrors(
  schema: AnswerSchema,
  rules: Rule[],
  values: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const name of Object.keys(values)) {
    if (!schema.properties[name]) errors[name] = `${name} is not a field`;
  }
  for (const [name, f] of Object.entries(schema.properties)) {
    const v = values[name];
    if (empty(v)) {
      if (schema.required?.includes(name)) errors[name] = `${name} is required`;
    } else {
      const problem = fieldProblem(name, f, v);
      if (problem) errors[name] = problem;
    }
  }
  for (const r of rules) {
    const applies = (!r.when || holds(r.when, values)) && (!r.unless || !holds(r.unless, values));
    if (applies && empty(values[r.require]) && !errors[r.require]) {
      errors[r.require] = r.message ?? `${r.require} is required`;
    }
  }
  return errors;
}
