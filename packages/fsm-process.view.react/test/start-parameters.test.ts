// The debugger's Start of a definition: an input per parameter, and the values it sends
// (statewalker/statewalker-root#768).
import { describe, expect, it } from "vitest";
import { parameterInputs, parametersOf } from "../src/debugger/start-parameters.ts";

const schema = {
  type: "object",
  properties: {
    who: { type: "string", title: "Who" },
    times: { type: "integer" },
    loud: { type: "boolean" },
    level: { enum: [1, 2, 3] },
    tone: { type: "string", enum: ["dry", "warm"] },
    extra: { type: "object" },
    tags: { type: "array" },
  },
  required: ["who", "level"],
};

describe("the parameters of a definition's Start", () => {
  it("gives an input per parameter it can take, by kind, and none for objects and arrays", () => {
    expect(parameterInputs(schema)).toEqual([
      { name: "who", label: "Who*", kind: "text" },
      { name: "times", label: "times", kind: "number" },
      { name: "loud", label: "loud", kind: "checkbox" },
      { name: "level", label: "level*", kind: "choice", options: ["1", "2", "3"] },
      { name: "tone", label: "tone", kind: "choice", options: ["dry", "warm"] },
    ]);
    expect(parameterInputs(null)).toEqual([]);
  });

  it("sends values of the schema's types, a choice as the enum's own value", () => {
    expect(
      parametersOf(schema, { who: "Ada", times: "3", loud: true, level: "1", tone: "1" }),
    ).toEqual({
      values: { who: "Ada", times: 3, loud: true, level: 2, tone: "warm" },
      ready: true,
    });
  });

  it("is not ready while a required parameter is empty; empty optional ones are left out", () => {
    expect(parametersOf(schema, { who: "", times: "" })).toEqual({
      values: { loud: false },
      ready: false,
    });
    expect(parametersOf(schema, { who: "Ada", level: "0" })).toEqual({
      values: { who: "Ada", loud: false, level: 1 },
      ready: true,
    });
  });
});
