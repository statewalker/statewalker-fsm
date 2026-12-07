import { Slots } from "@statewalker/shared-slots";
import { describe, expect, it } from "vitest";
import { type RequestElement, uiElementsSlot } from "../src/elements.ts";
import { SlotsEngine } from "../src/engine.ts";
import { approvalSchema, expenseProcess, questionsSchema } from "../src/expense.ts";
import type { AnswerSchema } from "../src/schema.ts";

/** The subset both Claude structured outputs and MCP elicitation take: flat, primitive fields. */
function inSubset(schema: AnswerSchema) {
  const allowed = new Set([
    "type",
    "title",
    "description",
    "enum",
    "format",
    "minLength",
    "minimum",
  ]);
  return (
    schema.type === "object" &&
    Object.values(schema.properties).every(
      (f) =>
        ["string", "number", "integer", "boolean"].includes(f.type) &&
        Object.keys(f).every((k) => allowed.has(k)),
    )
  );
}

describe("1. declare", () => {
  it("the process declares its requests as data, and publishes them on the slot", async () => {
    const declared = expenseProcess.stages.Collect.ui({});
    expect(JSON.parse(JSON.stringify(declared))).toEqual(declared);

    const slots = new Slots();
    const engine = new SlotsEngine(expenseProcess, slots);
    await engine.start();
    const request = slots.get(uiElementsSlot, "expense/Collect#1/questions") as RequestElement;
    expect(request).toMatchObject({
      kind: "input",
      requestKind: "questions",
      schema: questionsSchema,
      state: "Collect",
    });
    expect(slots.get(uiElementsSlot, "expense/Collect#1/intro")).toMatchObject({
      kind: "display",
      format: "markdown",
    });
  });

  it("both schemas stay within the structured-outputs / elicitation subset", () => {
    expect(inSubset(questionsSchema)).toBe(true);
    expect(inSubset(approvalSchema)).toBe(true);
    expect(questionsSchema.properties.receipt.format).toBe("uri");
  });

  it("answers are checked against the declared schema; a bad one is refused and stays open", async () => {
    const slots = new Slots();
    const engine = new SlotsEngine(expenseProcess, slots);
    await engine.start();
    const request = slots.get(uiElementsSlot, "expense/Collect#1/questions") as RequestElement;
    const result = request.answer({ title: "Taxi", amount: "much", receipt: "receipt.pdf" });
    expect(result).toEqual({
      ok: false,
      reason: "amount must be a number; receipt must be a URI",
    });
    expect(slots.getSnapshot(uiElementsSlot).has("expense/Collect#1/questions")).toBe(true);
  });
});
