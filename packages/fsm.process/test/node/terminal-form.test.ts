// A request's form in a terminal: one prompt per property of its answer schema, each line checked
// against the property, `:decline <reason>` at any prompt.
import { describe, expect, it } from "vitest";
import type { InputRequest } from "../../src/core/index.ts";
import { terminalForm } from "../../src/node/terminal-form.ts";

const request = (over: Partial<InputRequest>): InputRequest => ({
  id: "r",
  kind: "questions",
  message: "Describe the expense",
  schema: { type: "object", properties: {} },
  status: "open",
  ...over,
});

const expense = request({
  schema: {
    type: "object",
    properties: {
      title: { type: "string", title: "Title", minLength: 1 },
      amount: { type: "number", title: "Amount", minimum: 0 },
      count: { type: "integer", title: "Count", maximum: 3 },
      urgent: { type: "boolean", title: "Urgent" },
      currency: { type: "string", title: "Currency", enum: ["EUR", "USD"], default: "EUR" },
    },
    required: ["title", "amount"],
  },
});

/** Feeds lines; returns every prompt seen, the errors and the outcome. */
function fill(req: InputRequest, lines: string[]) {
  const form = terminalForm(req);
  if ("unsupported" in form) throw new Error(form.unsupported);
  const prompts: string[] = [form.prompt() as string];
  const errors: string[] = [];
  for (const line of lines) {
    const step = form.input(line);
    if ("error" in step) errors.push(step.error);
    if ("done" in step) return { prompts, errors, done: step.done };
    prompts.push(form.prompt() as string);
  }
  return { prompts, errors, done: undefined };
}

describe("terminalForm", () => {
  it("shows no way to decline an offer that takes none", () => {
    const intro = (over: Partial<InputRequest>) =>
      (terminalForm(request(over)) as { intro: string }).intro;
    expect(intro({ declinable: false })).not.toContain(":decline");
    expect(intro({})).toContain(":decline");
  });

  it("introduces the request with its message and kind", () => {
    const form = terminalForm(
      request({ display: [{ kind: "markdown", text: "Taxi from the airport" }] }),
    );
    expect("intro" in form && form.intro).toMatch(/Describe the expense/);
    expect("intro" in form && form.intro).toMatch(/Taxi from the airport/);
  });

  it("asks each property in order and gives the typed value", () => {
    const { prompts, errors, done } = fill(expense, ["Taxi", "12.5", "2", "y", "2"]);
    expect(errors).toEqual([]);
    expect(prompts[0]).toMatch(/^Title/);
    expect(prompts[1]).toMatch(/^Amount/);
    expect(prompts[4]).toMatch(/Currency.*1\) EUR.*2\) USD.*\[EUR\]/);
    expect(done).toEqual({
      action: "accept",
      value: { title: "Taxi", amount: 12.5, count: 2, urgent: true, currency: "USD" },
    });
  });

  it("refuses a value its property does not take and asks again", () => {
    const { errors, done } = fill(expense, [
      "",
      "Taxi",
      "lots",
      "-1",
      "3",
      "1.5",
      "4",
      "1",
      "maybe",
      "n",
      "GBP",
      "USD",
    ]);
    expect(errors).toEqual([
      expect.stringMatching(/required/),
      expect.stringMatching(/number/),
      expect.stringMatching(/at least 0/),
      expect.stringMatching(/integer/),
      expect.stringMatching(/at most 3/),
      expect.stringMatching(/y or n/),
      expect.stringMatching(/one of/),
    ]);
    expect(done).toEqual({
      action: "accept",
      value: { title: "Taxi", amount: 3, count: 1, urgent: false, currency: "USD" },
    });
  });

  it("leaves an optional property out on an empty line, or takes its default", () => {
    const { done } = fill(expense, ["Taxi", "0", "", "", ""]);
    expect(done).toEqual({
      action: "accept",
      value: { title: "Taxi", amount: 0, currency: "EUR" },
    });
  });

  it("takes the request's default over the property's", () => {
    const { prompts, done } = fill(request({ ...expense, default: { title: "Bus" } }), [
      "",
      "1",
      "",
      "",
      "",
    ]);
    expect(prompts[0]).toMatch(/\[Bus\]/);
    expect(done).toMatchObject({ value: { title: "Bus", amount: 1 } });
  });

  it("declines at any prompt", () => {
    expect(fill(expense, ["Taxi", ":decline not mine"]).done).toEqual({
      action: "decline",
      reason: "not mine",
    });
    expect(fill(expense, [":decline"]).done).toEqual({
      action: "decline",
      reason: "declined in the terminal",
    });
  });

  it("asks a choice by its options' labels, and its free text only for `other`", () => {
    const choice = request({
      kind: "choice",
      message: "Which way?",
      options: [
        { value: "rail", label: "By rail" },
        { value: "air", label: "By air" },
      ],
      other: true,
      schema: {
        type: "object",
        properties: {
          choice: { type: "string", title: "Choice", enum: ["rail", "air", "other"] },
          other: { type: "string", title: "Other" },
        },
        required: ["choice"],
      },
    });
    const picked = fill(choice, ["2"]);
    expect(picked.prompts[0]).toMatch(/1\) By rail.*2\) By air.*3\) other/);
    expect(picked.done).toEqual({ action: "accept", value: { choice: "air" } });
    expect(fill(choice, ["other", "by sea"]).done).toEqual({
      action: "accept",
      value: { choice: "other", other: "by sea" },
    });
  });

  it("does not take a files request, which needs uploads", () => {
    const form = terminalForm(request({ kind: "files", message: "Attach the receipt" }));
    expect(form).toMatchObject({ unsupported: expect.stringMatching(/files/) });
  });
});
