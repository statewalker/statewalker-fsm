// The form records (core/forms.ts): a visit's views, requests, actions and drafts, as data. Every
// operation is synchronous and returns the change it made; nothing waits for a person.
import { describe, expect, it } from "vitest";
import { decodeForms, encodeForms, Forms, openRequest } from "../../src/core/forms.ts";
import type { Actor } from "../../src/core/index.ts";
import { type AskSpec, normalizeAsk } from "../../src/definitions/index.ts";

const bob: Actor = { kind: "person", id: "bob" };
const details: AskSpec = {
  kind: "questions",
  message: "Describe the expense",
  schema: {
    type: "object",
    properties: { title: { type: "string", minLength: 1 }, amount: { type: "number" } },
    required: ["title"],
  },
  default: { title: "Lunch" },
};
const open = (forms: Forms, id = "details", visit = 1, deadline?: number) =>
  forms.open("Collect", visit, id, () => openRequest(id, details, {}, deadline));

describe("form records", () => {
  it("keeps an offer that takes no decline open until it is used", () => {
    const { ask } = normalizeAsk({ ...details, declinable: false });
    const forms = new Forms();
    forms.open("Collect", 1, "offer", () => openRequest("offer", ask!));
    const no = forms.answer("Collect", "offer", { action: "decline", reason: "no" }, bob, 5);
    expect(no.outcome).toMatchObject({ accepted: false, refusal: "invalid" });
    expect(no.change).toBeUndefined();
    expect(forms.get("Collect", "offer")).toMatchObject({ request: { status: "open" } });
    const yes = { action: "accept" as const, value: { title: "Taxi" } };
    expect(forms.answer("Collect", "offer", yes, bob, 6).outcome).toEqual({ accepted: true });
    expect(normalizeAsk({ ...details, declinable: "no" }).problems).toEqual([
      "declinable is true (the default) or false",
    ]);
  });

  it("opens a declared form once: opening it again returns the same record, unchanged", () => {
    const forms = new Forms();
    const first = open(forms);
    expect(first.change?.change).toBe("opened");
    expect(first.request).toMatchObject({
      id: "details",
      status: "open",
      default: { title: "Lunch" },
    });
    const again = open(forms);
    expect(again.change).toBeUndefined();
    expect(again.request).toEqual(first.request);
    expect(forms.records()).toHaveLength(1);
  });

  it("answers an open form; a second answer is stale; a bad one is invalid", () => {
    const forms = new Forms();
    open(forms);
    expect(
      forms.answer("Collect", "details", { action: "accept", value: {} }, bob, 5),
    ).toMatchObject({
      outcome: { accepted: false, refusal: "invalid" },
    });
    const done = forms.answer(
      "Collect",
      "details",
      { action: "accept", value: { title: "Taxi" } },
      bob,
      5,
    );
    expect(done.outcome).toEqual({ accepted: true });
    expect(done.change?.record).toMatchObject({
      request: {
        status: "answered",
        answer: { value: { title: "Taxi" } },
        answeredBy: bob,
        answeredAt: 5,
      },
    });
    expect(
      forms.answer("Collect", "details", { action: "decline", reason: "no" }, bob, 6).outcome,
    ).toMatchObject({ accepted: false, refusal: "stale" });
    expect(
      forms.answer("Collect", "nope", { action: "decline", reason: "" }, bob, 6).outcome,
    ).toMatchObject({
      refusal: "gone",
    });
  });

  it("keeps a draft in the record until the form is answered; unchanged drafts change nothing", () => {
    const forms = new Forms();
    open(forms);
    const drafted = forms.draft("Collect", "details", { value: { title: "Ta" } });
    expect(drafted.outcome).toEqual({ accepted: true });
    expect(drafted.change?.change).toBe("drafted");
    expect(forms.get("Collect", "details")).toMatchObject({ draft: { value: { title: "Ta" } } });
    expect(forms.draft("Collect", "details", { value: { title: "Ta" } }).change).toBeUndefined();
    forms.answer("Collect", "details", { action: "accept", value: { title: "Taxi" } }, bob, 5);
    expect(forms.draft("Collect", "details", { value: { title: "x" } }).outcome).toMatchObject({
      refusal: "stale",
    });
    expect(forms.draft("Collect", "details", { value: 1 } as never).outcome).toMatchObject({
      accepted: false,
    });
  });

  it("offers an action once and records its single run", () => {
    const forms = new Forms();
    const offered = forms.offer("Review", 1, "withdraw", "Withdraw", "actions");
    expect(offered.action).toEqual({ label: "Withdraw" });
    expect(offered.change?.change).toBe("shown");
    expect(forms.offer("Review", 1, "withdraw", "Withdraw", "actions").change).toBeUndefined();
    const ran = forms.run("Review", "actions", "withdraw", { why: 1 }, bob, 9);
    expect(ran.outcome).toEqual({ accepted: true });
    expect(forms.offer("Review", 1, "withdraw", "Withdraw", "actions").action).toEqual({
      label: "Withdraw",
      run: { input: { why: 1 }, actor: bob, at: 9 },
    });
    expect(forms.run("Review", "actions", "withdraw", {}, bob, 10).outcome).toMatchObject({
      refusal: "disabled",
    });
    expect(forms.run("Review", "actions", "other", {}, bob, 10).outcome).toMatchObject({
      refusal: "gone",
    });
  });

  it("expires at its deadline, or answers with its default when onExpiry is default", () => {
    const forms = new Forms();
    open(forms, "details", 1, 100);
    expect(forms.expire("Collect", "details", "expire", 100)?.change).toBe("expired");
    expect(forms.get("Collect", "details")).toMatchObject({ request: { status: "expired" } });
    const other = new Forms();
    open(other, "details", 1, 100);
    expect(other.expire("Collect", "details", "default", 100)?.record).toMatchObject({
      request: {
        status: "answered",
        answer: { action: "accept", value: { title: "Lunch" } },
        answeredBy: "deadline",
      },
    });
    expect(other.expire("Collect", "details", "expire", 101)).toBeUndefined();
  });

  it("withdraws open forms, and drops a visit's records when it ends", () => {
    const forms = new Forms();
    open(forms);
    forms.show("Collect", 1, "intro", [{ kind: "markdown", text: "hi" }]);
    expect(forms.withdraw().map((c) => c.record.key)).toEqual(["details"]);
    expect(forms.end("Collect", 1).map((r) => r.key)).toEqual(["details", "intro"]);
    expect(forms.records()).toEqual([]);
  });

  it("encodes and decodes its records; a snapshot's records come back as they were", () => {
    const forms = new Forms();
    open(forms);
    forms.draft("Collect", "details", { value: { title: "Ta" }, reason: "maybe" });
    const restored = new Forms();
    restored.restore(decodeForms(encodeForms(forms.records())));
    expect(restored.records()).toEqual(forms.records());
    expect(() => decodeForms([{ type: "nope" }])).toThrow();
  });
});
