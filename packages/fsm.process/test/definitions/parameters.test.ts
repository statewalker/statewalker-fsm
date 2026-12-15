// The parameters a run or a child starts with: the process's `parameters` schema's defaults
// filled in, then checked (statewalker/statewalker-fsm#218, #309).
import { describe, expect, it } from "vitest";
import { ParametersError, startParameters } from "../../src/definitions/index.ts";
import type { JsonSchema } from "../../src/definitions/types.ts";

const schema: JsonSchema = {
  type: "object",
  required: ["employee"],
  additionalProperties: false,
  properties: {
    employee: { type: "string" },
    ackWindowMs: { type: "integer", default: 900000 },
    options: {
      type: "object",
      properties: { mode: { type: "string", default: "fast" }, tags: { type: "array" } },
    },
  },
};

const refusal = (fn: () => unknown) => {
  try {
    fn();
  } catch (error) {
    return error as ParametersError;
  }
  throw new Error("expected a ParametersError");
};

describe("startParameters", () => {
  it("fills in the default of every absent property", () => {
    expect(startParameters("P", schema, { employee: "ann" })).toEqual({
      employee: "ann",
      ackWindowMs: 900000,
    });
  });

  it("keeps a given value over the default, even a falsy one", () => {
    expect(startParameters("P", schema, { employee: "ann", ackWindowMs: 0 }).ackWindowMs).toBe(0);
  });

  it("fills in the defaults inside a given object", () => {
    expect(startParameters("P", schema, { employee: "ann", options: {} }).options).toEqual({
      mode: "fast",
    });
  });

  it("never shares a default's value between two starts", () => {
    const shared: JsonSchema = { properties: { list: { type: "array", default: [] } } };
    const a = startParameters("P", shared, {});
    (a.list as unknown[]).push(1);
    expect(startParameters("P", shared, {}).list).toEqual([]);
  });

  it("does not change what it was given", () => {
    const given = { employee: "ann" };
    startParameters("P", schema, given);
    expect(given).toEqual({ employee: "ann" });
  });

  it("refuses parameters that do not match, naming the process and each problem", () => {
    const error = refusal(() => startParameters("Leave", schema, { ackWindowMs: "soon", x: 1 }));
    expect(error).toBeInstanceOf(ParametersError);
    expect(error.name).toBe("ParametersError");
    expect(error.process).toBe("Leave");
    expect(error.problems).toEqual([
      "parameters.employee is required",
      "parameters.ackWindowMs must be an integer",
      "parameters.x is not allowed",
    ]);
    expect(error.message).toBe(
      "the parameters of Leave: parameters.employee is required; parameters.ackWindowMs must be an integer; parameters.x is not allowed",
    );
  });

  it("counts a required property with a default as given", () => {
    const withDefault: JsonSchema = {
      required: ["who"],
      properties: { who: { type: "string", default: "anyone" } },
    };
    expect(startParameters("P", withDefault, undefined)).toEqual({ who: "anyone" });
  });

  it("accepts any parameters of a process that declares no schema", () => {
    expect(startParameters("P", undefined, { a: 1 })).toEqual({ a: 1 });
    expect(startParameters("P", undefined, undefined)).toEqual({});
  });

  it("only fills in the defaults when asked not to check", () => {
    expect(startParameters("P", schema, { extra: true }, { check: false })).toEqual({
      extra: true,
      ackWindowMs: 900000,
    });
  });
});
