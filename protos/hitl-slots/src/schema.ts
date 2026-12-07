// The answer schemas: the JSON Schema subset both Claude structured outputs and MCP elicitation
// accept (a flat object of primitive properties). `validate` checks an answer against it.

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
  additionalProperties?: false;
}

/** Problems of `value` against `schema`; empty when it conforms. */
export function validate(schema: AnswerSchema, value: unknown): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return ["the answer must be an object"];
  }
  const answer = value as Record<string, unknown>;
  const problems: string[] = [];
  for (const name of schema.required ?? []) {
    if (answer[name] === undefined || answer[name] === "") problems.push(`${name} is required`);
  }
  for (const [name, v] of Object.entries(answer)) {
    const field = schema.properties[name];
    if (!field) {
      if (schema.additionalProperties === false) problems.push(`${name} is not expected`);
      continue;
    }
    if (v === undefined || v === "") continue;
    const problem = checkField(field, v);
    if (problem) problems.push(`${name} ${problem}`);
  }
  return problems;
}

function checkField(field: FieldSchema, v: unknown): string | undefined {
  switch (field.type) {
    case "string":
      if (typeof v !== "string") return "must be a string";
      if (field.enum && !field.enum.includes(v)) return `must be one of ${field.enum.join(", ")}`;
      if (field.minLength !== undefined && v.length < field.minLength) return "is too short";
      if (field.format === "uri" && !/^[a-z][a-z0-9+.-]*:\S+$/i.test(v)) return "must be a URI";
      return undefined;
    case "number":
    case "integer":
      if (typeof v !== "number" || Number.isNaN(v)) return "must be a number";
      if (field.type === "integer" && !Number.isInteger(v)) return "must be an integer";
      if (field.minimum !== undefined && v < field.minimum) return `must be >= ${field.minimum}`;
      return undefined;
    case "boolean":
      return typeof v === "boolean" ? undefined : "must be a boolean";
  }
}
