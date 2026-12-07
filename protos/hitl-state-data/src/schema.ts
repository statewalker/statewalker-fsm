import type { AnswerSchema, RequiredUnless } from "./protocol.ts";

/** Check an answer against the schema subset and the request's rules; returns the problems. */
export function validateAnswer(
  schema: AnswerSchema,
  rules: RequiredUnless[] = [],
  answer: unknown,
): string[] {
  if (typeof answer !== "object" || answer === null || Array.isArray(answer)) {
    return ["answer must be an object"];
  }
  const value = answer as Record<string, unknown>;
  const problems: string[] = [];
  for (const key of Object.keys(value)) {
    if (!(key in schema.properties)) problems.push(`${key}: not in the schema`);
  }
  const present = (k: string) => value[k] !== undefined && value[k] !== "";
  for (const key of schema.required ?? []) {
    if (!present(key)) problems.push(`${key}: required`);
  }
  for (const rule of rules) {
    const exempt = Object.entries(rule.unless).every(([k, v]) => value[k] === v);
    if (!exempt && !present(rule.require)) problems.push(`${rule.require}: required`);
  }
  for (const [key, prop] of Object.entries(schema.properties)) {
    const v = value[key];
    if (v === undefined) continue;
    const ok =
      prop.type === "string"
        ? typeof v === "string"
        : prop.type === "boolean"
          ? typeof v === "boolean"
          : typeof v === "number" && (prop.type === "number" || Number.isInteger(v));
    if (!ok) {
      problems.push(`${key}: expected ${prop.type}`);
      continue;
    }
    if (prop.enum && !prop.enum.includes(v as string)) {
      problems.push(`${key}: one of ${prop.enum.join(", ")}`);
    }
    if (prop.minimum !== undefined && (v as number) < prop.minimum) {
      problems.push(`${key}: at least ${prop.minimum}`);
    }
    if (prop.format === "uri" && !URL.canParse(v as string)) problems.push(`${key}: not a URI`);
  }
  return problems;
}
